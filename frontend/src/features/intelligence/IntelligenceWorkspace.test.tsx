import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { IntelligenceWorkspace } from './IntelligenceWorkspace'
import { intelligenceApi } from '../../services/api/intelligence'

import type { ValidatedKnowledgeGraph, MisconceptionReport } from '../../schemas/intelligence'

vi.mock('../../services/api/intelligence', () => ({
  intelligenceApi: {
    getKnowledgeGraph: vi.fn(),
    getMisconceptions: vi.fn(),
  },
}))

vi.mock('./KnowledgeGraph', () => ({
  KnowledgeGraph: ({
    selectedId,
    onSelect,
    motionEnabled,
  }: {
    selectedId: string | null
    onSelect: (id: string | null) => void
    motionEnabled: boolean
  }) => (
    <section aria-label="Test knowledge graph">
      <p>Graph selection: {selectedId ?? 'none'}</p>
      <p>Motion: {String(motionEnabled)}</p>
      <button onClick={() => onSelect('linux.os')}>Select operating system</button>
    </section>
  ),
}))

vi.mock('./ConceptInspector', () => ({
  ConceptInspector: ({
    selectedId,
    onSelect,
  }: {
    selectedId: string | null
    onSelect: (id: string) => void
  }) => (
    <aside aria-label="Test concept inspector">
      <p>Inspector selection: {selectedId ?? 'none'}</p>
      <button onClick={() => onSelect('linux.shell')}>Inspect shell</button>
    </aside>
  ),
}))

const graph: ValidatedKnowledgeGraph = {
  nodes: [
    {
      id: 'linux.os',
      label: 'Operating System Basics',
      mastery: 0,
      status: 'gap',
    },
    {
      id: 'linux.shell',
      label: 'Shell Fundamentals',
      mastery: 1,
      status: 'learning',
    },
  ],
  edges: [
    {
      source: 'linux.os',
      target: 'linux.shell',
      relation: 'prerequisite',
    },
  ],
}

const report: MisconceptionReport = {
  session_id: 'session-1',
  topic_id: 'linux-fundamentals',
  total_answers: 2,
  findings: [],
  concepts: [
    {
      concept_id: 'linux.os',
      answered: 1,
      correct: 0,
      score: 0,
      knowledge_gaps: 1,
      suspected_misconceptions: 0,
      fragile_understanding: 0,
      weak_prerequisites: [],
    },
    {
      concept_id: 'linux.shell',
      answered: 1,
      correct: 1,
      score: 1,
      knowledge_gaps: 0,
      suspected_misconceptions: 0,
      fragile_understanding: 0,
      weak_prerequisites: ['linux.os'],
    },
  ],
  evidence: [
    {
      question_id: 'question-1',
      concept_id: 'linux.os',
      selected_answer: 'Text editor',
      correct_answer: 'Operating system',
      correct: false,
      confidence: 0.25,
      classification: 'knowledge_gap',
      correction: 'An operating system manages system resources.',
    },
    {
      question_id: 'question-2',
      concept_id: 'linux.shell',
      selected_answer: 'Command interpreter',
      correct_answer: 'Command interpreter',
      correct: true,
      confidence: 0.9,
      classification: 'correct_understanding',
      correction: 'A shell interprets commands.',
    },
  ],
}

const getGraph = vi.mocked(intelligenceApi.getKnowledgeGraph)
const getReport = vi.mocked(intelligenceApi.getMisconceptions)

function openWorkspace(
  overrides: Partial<React.ComponentProps<typeof IntelligenceWorkspace>> = {},
) {
  return render(
    <IntelligenceWorkspace
      sessionId="session-1"
      topicId="linux-fundamentals"
      topicTitle="Linux Fundamentals"
      onExit={vi.fn()}
      {...overrides}
    />,
  )
}

async function waitForOverview() {
  return screen.findByRole('button', {
    name: /overview/i,
  })
}

async function waitForGraph() {
  await waitForOverview()

  const user = userEvent.setup()

  await user.click(
    screen.getByRole('button', {
      name: /knowledge map/i,
    }),
  )

  return screen.findByRole('region', {
    name: 'Test knowledge graph',
  })
}

beforeEach(() => {
  getGraph.mockReset()
  getReport.mockReset()

  getGraph.mockResolvedValue(graph)
  getReport.mockResolvedValue(report)
})

describe('Intelligence workspace controller', () => {
  it('requests intelligence for the exact session', async () => {
    openWorkspace()

    await waitForOverview()

    expect(getGraph).toHaveBeenCalledWith('session-1', expect.any(AbortSignal))

    expect(getReport).toHaveBeenCalledWith('session-1', expect.any(AbortSignal))
  })

  it('displays loading without exposing incomplete intelligence', () => {
    getGraph.mockImplementation(() => new Promise<ValidatedKnowledgeGraph>(() => {}))

    openWorkspace()

    expect(screen.getByRole('status')).toHaveTextContent('Preparing your knowledge map')

    expect(
      screen.queryByRole('region', {
        name: 'Test knowledge graph',
      }),
    ).not.toBeInTheDocument()
  })

  it('displays verified intelligence metrics', async () => {
    openWorkspace()

    await waitForOverview()

    for (const [label, value] of [
      ['Concepts to explore', '2'],
      ['Knowledge gaps', '1'],
      ['Ideas to review', '0'],
      ['Strong diagnostic results', '0'],
    ]) {
      expect(screen.getByText(label).parentElement).toHaveTextContent(value!)
    }
  })

  it('synchronizes graph selection with the inspector', async () => {
    const user = userEvent.setup()

    openWorkspace()
    await waitForGraph()

    await user.click(
      screen.getByRole('button', {
        name: 'Select operating system',
      }),
    )

    expect(screen.getByText('Inspector selection: linux.os')).toBeInTheDocument()
  })

  it('synchronizes inspector selection with the graph', async () => {
    const user = userEvent.setup()

    openWorkspace()
    await waitForGraph()

    await user.click(screen.getByRole('button', { name: 'Inspect shell' }))

    expect(screen.getByText('Graph selection: linux.shell')).toBeInTheDocument()
  })

  it('forwards the disabled motion preference', async () => {
    openWorkspace({ motionEnabled: false })

    await waitForGraph()

    expect(screen.getByText('Motion: false')).toBeInTheDocument()
  })

  it('rejects intelligence from another session', async () => {
    getReport.mockResolvedValue({
      ...report,
      session_id: 'wrong-session',
    })

    openWorkspace()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Intelligence temporarily unavailable',
    )

    expect(
      screen.queryByRole('region', {
        name: 'Test knowledge graph',
      }),
    ).not.toBeInTheDocument()
  })

  it('rejects intelligence from another subject', async () => {
    getReport.mockResolvedValue({
      ...report,
      topic_id: 'networking-fundamentals',
    })

    openWorkspace()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Intelligence temporarily unavailable',
    )
  })

  it('handles knowledge graph retrieval failure', async () => {
    getGraph.mockRejectedValue(new Error('Graph unavailable'))

    openWorkspace()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Your existing assessment has not been reset',
    )
  })

  it('handles misconception report retrieval failure', async () => {
    getReport.mockRejectedValue(new Error('Report unavailable'))

    openWorkspace()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Intelligence temporarily unavailable',
    )
  })

  it('retries both intelligence requests after failure', async () => {
    const user = userEvent.setup()

    getGraph.mockRejectedValueOnce(new Error('Temporary failure'))

    openWorkspace()

    await screen.findByRole('alert')

    await user.click(
      screen.getByRole('button', {
        name: 'Retry loading intelligence',
      }),
    )

    await waitForOverview()

    expect(getGraph).toHaveBeenCalledTimes(2)
    expect(getReport).toHaveBeenCalledTimes(2)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('returns to completed assessment results', async () => {
    const user = userEvent.setup()
    const onExit = vi.fn()

    openWorkspace({ onExit })

    await waitForOverview()

    await user.click(
      screen.getByRole('button', {
        name: 'Back to assessment results',
      }),
    )

    expect(onExit).toHaveBeenCalledOnce()
  })

  it('cancels outstanding requests when unmounted', async () => {
    getGraph.mockImplementation(() => new Promise<ValidatedKnowledgeGraph>(() => {}))

    getReport.mockImplementation(() => new Promise<MisconceptionReport>(() => {}))

    const { unmount } = openWorkspace()

    await waitFor(() => {
      expect(getGraph).toHaveBeenCalledOnce()
      expect(getReport).toHaveBeenCalledOnce()
    })

    const graphSignal = getGraph.mock.calls[0]![1]
    const reportSignal = getReport.mock.calls[0]![1]

    unmount()

    expect(graphSignal?.aborted).toBe(true)
    expect(reportSignal?.aborted).toBe(true)
  })

  it('isolates selection when the assessment session changes', async () => {
    const user = userEvent.setup()

    const { rerender } = openWorkspace()

    await waitForGraph()

    await user.click(
      screen.getByRole('button', {
        name: 'Select operating system',
      }),
    )

    expect(screen.getByText('Graph selection: linux.os')).toBeInTheDocument()

    getReport.mockResolvedValue({
      ...report,
      session_id: 'session-2',
    })

    rerender(
      <IntelligenceWorkspace
        sessionId="session-2"
        topicId="linux-fundamentals"
        topicTitle="Linux Fundamentals"
        onExit={vi.fn()}
      />,
    )

    await waitForGraph()

    expect(screen.getByText('Graph selection: none')).toBeInTheDocument()

    expect(screen.getByText('Inspector selection: none')).toBeInTheDocument()

    expect(getGraph).toHaveBeenLastCalledWith('session-2', expect.any(AbortSignal))
  })
})

describe('Redesigned intelligence navigation', () => {
  it('opens overview before displaying the graph', async () => {
    openWorkspace()

    const overview = await waitForOverview()

    expect(overview).toHaveAttribute('aria-current', 'page')

    expect(
      screen.queryByRole('region', {
        name: 'Test knowledge graph',
      }),
    ).not.toBeInTheDocument()

    expect(
      screen.queryByRole('complementary', {
        name: 'Test concept inspector',
      }),
    ).not.toBeInTheDocument()

    expect(
      screen.getByRole('button', {
        name: 'Review my answers',
      }),
    ).toBeInTheDocument()
  })

  it('displays genuine answer evidence and explanations', async () => {
    const user = userEvent.setup()

    openWorkspace()
    await waitForOverview()

    await user.click(
      screen.getByRole('button', {
        name: 'Review my answers',
      }),
    )

    expect(
      screen.getByRole('region', {
        name: 'Assessment answer review',
      }),
    ).toBeInTheDocument()

    expect(screen.getByText('Text editor')).toBeInTheDocument()

    expect(screen.getByText('Operating system')).toBeInTheDocument()

    expect(screen.getByText('An operating system manages system resources.')).toBeInTheDocument()

    expect(screen.getAllByRole('article')).toHaveLength(2)
  })

  it('filters correct and incorrect responses', async () => {
    const user = userEvent.setup()

    openWorkspace()
    await waitForOverview()

    await user.click(
      screen.getByRole('button', {
        name: /answer review/i,
      }),
    )

    await user.click(
      screen.getByRole('button', {
        name: 'Incorrect (1)',
      }),
    )

    expect(screen.getAllByRole('article')).toHaveLength(1)
    expect(screen.getByText('Text editor')).toBeInTheDocument()

    await user.click(
      screen.getByRole('button', {
        name: 'Correct (1)',
      }),
    )

    expect(screen.getAllByRole('article')).toHaveLength(1)
    expect(screen.queryByText('Text editor')).not.toBeInTheDocument()

    expect(screen.getByText('A shell interprets commands.')).toBeInTheDocument()
  })

  it('preserves concept selection without refetching evidence', async () => {
    const user = userEvent.setup()

    openWorkspace()
    await waitForGraph()

    await user.click(
      screen.getByRole('button', {
        name: 'Select operating system',
      }),
    )

    await user.click(
      screen.getByRole('button', {
        name: /overview/i,
      }),
    )

    expect(
      screen.queryByRole('region', {
        name: 'Test knowledge graph',
      }),
    ).not.toBeInTheDocument()

    await waitForGraph()

    expect(screen.getByText('Graph selection: linux.os')).toBeInTheDocument()

    expect(screen.getByText('Inspector selection: linux.os')).toBeInTheDocument()

    expect(getGraph).toHaveBeenCalledOnce()
    expect(getReport).toHaveBeenCalledOnce()
  })
})
