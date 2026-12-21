import { render, screen, within, fireEvent } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { learningEngineApi } from '../../services/api/learning-engine'
import { VerifiedProgress } from './VerifiedProgress'

vi.mock('../../services/api/learning-engine', () => ({
  learningEngineApi: {
    getProgress: vi.fn(),
  },
}))

type Progress = Awaited<ReturnType<typeof learningEngineApi.getProgress>>

const older = {
  sessionId: 'linux-old',
  topicId: 'linux-fundamentals',
  title: 'Linux Fundamentals',
}

const newer = {
  ...older,
  sessionId: 'linux-new',
}

const algebra = {
  sessionId: 'algebra-one',
  topicId: 'algebra',
  title: 'Algebra',
}

function progress(session: typeof older, concepts: string[], active = false): Progress {
  return {
    session_id: session.sessionId,
    topic_id: session.topicId,
    mastered_concepts: concepts,
    mastered_count: concepts.length,
    total_concepts: 8,
    mastery_percentage: (concepts.length / 8) * 100,
    active_attempt_id: active ? 'attempt-one' : null,
    attempts: active
      ? [
          {
            attempt_id: 'attempt-one',
            concept_id: 'linux.shell',
            status: 'active',
          },
        ]
      : [],
  } as Progress
}

function respond(...responses: Progress[]) {
  vi.mocked(learningEngineApi.getProgress).mockImplementation(async (sessionId) => {
    const response = responses.find((item) => item.session_id === sessionId)

    if (!response) throw new Error('Progress unavailable')

    return response
  })
}

describe('Historical verified mastery', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('deduplicates overlapping mastery across sessions', async () => {
    respond(
      progress(older, ['linux.os', 'linux.shell']),
      progress(newer, ['linux.os', 'linux.filesystem']),
    )

    render(<VerifiedProgress sessions={[newer, older]} onResume={vi.fn()} />)

    const summary = await screen.findByRole('region', {
      name: 'Consolidated subject mastery',
    })

    expect(within(summary).getByText('3/8 unique concepts mastered')).toBeInTheDocument()
  })

  it('preserves previous mastery after a new diagnostic', async () => {
    respond(progress(older, ['linux.os', 'linux.shell']), progress(newer, []))

    render(<VerifiedProgress sessions={[newer, older]} onResume={vi.fn()} />)

    expect(await screen.findByText('2/8 unique concepts mastered')).toBeInTheDocument()
  })

  it('maintains independent subject totals', async () => {
    respond(progress(older, ['linux.os', 'linux.shell']), progress(algebra, ['algbr.expressions']))

    render(<VerifiedProgress sessions={[older, algebra]} onResume={vi.fn()} />)

    expect(await screen.findByText('2/8 unique concepts mastered')).toBeInTheDocument()

    expect(screen.getByText('1/8 unique concepts mastered')).toBeInTheDocument()
  })

  it('resumes an unfinished historical mastery assessment', async () => {
    respond(progress(older, ['linux.os'], true), progress(newer, []))

    const resume = vi.fn()

    render(<VerifiedProgress sessions={[newer, older]} onResume={resume} />)

    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Resume mastery assessment',
      }),
    )

    expect(resume).toHaveBeenCalledWith(older.sessionId, 'linux.shell')
  })

  it('opens the correct historical roadmap', async () => {
    respond(progress(older, ['linux.os']), progress(newer, []))

    const resume = vi.fn()

    render(<VerifiedProgress sessions={[newer, older]} onResume={resume} />)

    const buttons = await screen.findAllByRole('button', {
      name: 'Open learning roadmap',
    })

    expect(buttons).toHaveLength(2)

    fireEvent.click(buttons[1])

    expect(resume).toHaveBeenCalledWith(older.sessionId, undefined)
  })

  it('excludes unavailable sessions without inventing progress', async () => {
    respond(progress(older, ['linux.os']))

    render(<VerifiedProgress sessions={[older, newer]} onResume={vi.fn()} />)

    expect(await screen.findByText('1/8 unique concepts mastered')).toBeInTheDocument()

    expect(screen.getByText(/Some sessions could not be verified/)).toBeInTheDocument()
  })

  it('rejects backend session identity mismatches', async () => {
    vi.mocked(learningEngineApi.getProgress).mockResolvedValue(progress(newer, ['linux.os']))

    render(<VerifiedProgress sessions={[older]} onResume={vi.fn()} />)

    expect(await screen.findByText('Learning session mismatch.')).toBeInTheDocument()

    expect(
      screen.queryByRole('region', {
        name: 'Consolidated subject mastery',
      }),
    ).not.toBeInTheDocument()
  })

  it('does not request progress when no sessions exist', () => {
    const { container } = render(<VerifiedProgress sessions={[]} onResume={vi.fn()} />)

    expect(container).toBeEmptyDOMElement()
    expect(learningEngineApi.getProgress).not.toHaveBeenCalled()
  })
})
