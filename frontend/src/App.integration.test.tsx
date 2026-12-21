import { within, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { archiveAssessment, loadAssessmentHistory } from './features/diagnostics/assessment-history'
import { learningApi } from './services/api/learning'
import App from './App'

vi.mock('./services/api/learning', () => ({
  learningApi: {
    createSession: vi.fn(),
    startDiagnostic: vi.fn(),
    submitAnswer: vi.fn(),
    getResults: vi.fn(),
  },
}))

vi.mock('./features/intelligence/IntelligenceWorkspace', () => ({
  IntelligenceWorkspace: ({ sessionId, topicId }: { sessionId: string; topicId: string }) => (
    <section aria-label="Selected assessment evidence">
      <p>Selected session: {sessionId}</p>
      <p>Canonical subject: {topicId}</p>
    </section>
  ),
}))

const linuxQuestion = {
  id: 'linux.os.q1',
  concept_id: 'linux.os',
  prompt: 'What manages hardware and system resources?',
  options: ['Operating system', 'Text editor'],
}

const networkQuestion = {
  id: 'net.ip.q1',
  concept_id: 'net.ip',
  prompt: 'What identifies a network interface at the IP layer?',
  options: ['IP address', 'Filename'],
}

beforeEach(() => {
  vi.mocked(learningApi.createSession).mockReset()
  vi.mocked(learningApi.startDiagnostic).mockReset()
  vi.mocked(learningApi.submitAnswer).mockReset()
  vi.mocked(learningApi.getResults).mockReset()

  vi.mocked(learningApi.createSession).mockImplementation(async (topicId) => ({
    id: 'integration-session',
    topic_id: topicId,
    status: 'created',
    created_at: '2026-12-15T10:00:00Z',
  }))

  vi.mocked(learningApi.startDiagnostic).mockResolvedValue({
    session_id: 'integration-session',
    questions: [linuxQuestion],
    total_questions: 1,
  })

  vi.mocked(learningApi.submitAnswer).mockResolvedValue({
    session_id: 'integration-session',
    question_id: linuxQuestion.id,
    accepted: true,
    answered: 1,
    total_questions: 1,
    completed: true,
  })

  vi.mocked(learningApi.getResults).mockResolvedValue({
    session_id: 'integration-session',
    answered: 1,
    correct: 1,
    total_questions: 1,
    completed: true,
    score: 1,
    concepts: [
      {
        concept_id: 'linux.os',
        answered: 1,
        correct: 1,
        total: 1,
        score: 1,
        average_confidence: 0.9,
      },
    ],
  })
})

async function openAssessment(domain: RegExp = /linux fundamentals/i) {
  const user = userEvent.setup()

  render(<App />)
  await user.click(screen.getByRole('button', { name: 'My subjects' }))

  await user.click(screen.getByRole('button', { name: domain }))

  await user.click(
    screen.getByRole('button', {
      name: /start assessment/i,
    }),
  )

  await screen.findByRole('region', { name: 'Live diagnostic workspace' }, { timeout: 5000 })

  return user
}

async function beginAssessment(
  user: ReturnType<typeof userEvent.setup>,
  prompt = linuxQuestion.prompt,
) {
  await user.click(
    screen.getByRole('button', {
      name: 'Begin live assessment',
    }),
  )

  await screen.findByText(prompt)
}

describe('SYNAPSE application integration', () => {
  it('starts the Linux assessment directly', async () => {
    const user = await openAssessment()

    expect(learningApi.createSession).not.toHaveBeenCalled()

    await beginAssessment(user)

    expect(
      screen.getByRole('region', {
        name: 'Diagnostic assessment',
      }),
    ).toBeInTheDocument()

    expect(learningApi.createSession).toHaveBeenCalledWith(
      'linux-fundamentals',
      expect.any(AbortSignal),
    )

    expect(screen.getByText(linuxQuestion.prompt)).toBeInTheDocument()
  })

  it('starts the networking assessment directly', async () => {
    vi.mocked(learningApi.startDiagnostic).mockResolvedValue({
      session_id: 'integration-session',
      questions: [networkQuestion],
      total_questions: 1,
    })

    const user = await openAssessment(/networking fundamentals/i)

    await beginAssessment(user, networkQuestion.prompt)

    expect(learningApi.createSession).toHaveBeenCalledWith(
      'networking-fundamentals',
      expect.any(AbortSignal),
    )

    expect(screen.getByText(networkQuestion.prompt)).toBeInTheDocument()
  })

  it('moves keyboard focus to the assessment workspace', async () => {
    await openAssessment()

    expect(screen.getByRole('main')).toHaveFocus()
  })

  it('protects assessment responses from accidental exit', async () => {
    const user = await openAssessment()

    await beginAssessment(user)

    await user.click(screen.getByRole('radio', { name: 'Operating system' }))

    await user.click(screen.getByRole('button', { name: 'Exit assessment' }))

    await user.click(screen.getByRole('button', { name: 'Continue assessment' }))

    expect(screen.getByRole('radio', { name: 'Operating system' })).toBeChecked()

    expect(learningApi.submitAnswer).not.toHaveBeenCalled()
  })

  it('completes the workflow and restores workspace focus', async () => {
    const user = await openAssessment()

    await beginAssessment(user)

    await user.click(screen.getByRole('radio', { name: 'Operating system' }))

    await user.click(screen.getByRole('radio', { name: /^confident/i }))

    await user.click(screen.getByRole('button', { name: 'Review responses' }))

    await user.click(screen.getByRole('button', { name: 'Finish assessment' }))

    expect(await screen.findByText('BACKEND-VERIFIED RESULTS')).toBeInTheDocument()

    expect(learningApi.submitAnswer).toHaveBeenCalledWith(
      {
        session_id: 'integration-session',
        question_id: linuxQuestion.id,
        selected_index: 0,
        confidence: 0.9,
      },
      expect.any(AbortSignal),
    )

    expect(learningApi.getResults).toHaveBeenCalledWith(
      'integration-session',
      expect.any(AbortSignal),
    )

    expect(
      within(
        screen.getByRole('region', {
          name: 'Diagnostic result summary',
        }),
      ).getByText('100%', { selector: 'strong' }),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Return to workspace' }))

    expect(screen.getByRole('heading', { name: /my subjects/i })).toBeInTheDocument()

    expect(screen.getByRole('button', { name: /start assessment/i })).toHaveFocus()
  })
  it('keeps sidebar navigation usable and resumes saved answers', async () => {
    const user = await openAssessment()
    await beginAssessment(user)
    await user.click(screen.getByRole('radio', { name: 'Operating system' }))
    await user.click(screen.getByRole('radio', { name: /^confident/i }))

    const navigation = screen.getByRole('navigation', { name: 'Main navigation' })
    await user.click(within(navigation).getByRole('button', { name: 'My progress' }))
    expect(screen.getByRole('heading', { name: 'My progress' })).toBeInTheDocument()
    await user.click(within(navigation).getByRole('button', { name: 'Assessment' }))
    await user.click(screen.getByRole('button', { name: 'Resume assessment' }))

    expect(await screen.findByRole('radio', { name: 'Operating system' })).toBeChecked()
    expect(screen.getByRole('radio', { name: /^confident/i })).toBeChecked()
    expect(learningApi.createSession).toHaveBeenCalledOnce()
    expect(learningApi.submitAnswer).not.toHaveBeenCalled()
  })

  it('shows canonical assessment history and opens a distinct new attempt', async () => {
    const user = await openAssessment()
    await beginAssessment(user)
    await user.click(screen.getByRole('radio', { name: 'Operating system' }))
    await user.click(screen.getByRole('radio', { name: /^confident/i }))
    await user.click(screen.getByRole('button', { name: 'Review responses' }))
    await user.click(screen.getByRole('button', { name: 'Finish assessment' }))
    await screen.findByText('BACKEND-VERIFIED RESULTS')

    const navigation = screen.getByRole('navigation', { name: 'Main navigation' })
    await user.click(within(navigation).getByRole('button', { name: 'Assessment history' }))
    expect(screen.getByRole('button', { name: 'View this attempt' })).toBeInTheDocument()
    expect(loadAssessmentHistory('linux-fundamentals')).toMatchObject({
      status: 'ready',
      attempts: [{ result: { session_id: 'integration-session' } }],
    })
    await user.click(within(navigation).getByRole('button', { name: 'Assessment' }))
    await user.click(screen.getByRole('button', { name: 'Start new assessment' }))
    expect(await screen.findByRole('button', { name: 'Begin live assessment' })).toBeInTheDocument()

    vi.mocked(learningApi.createSession).mockResolvedValueOnce({
      id: 'second-session',
      topic_id: 'linux-fundamentals',
      status: 'created',
      created_at: '2026-12-15T11:00:00Z',
    })
    vi.mocked(learningApi.startDiagnostic).mockResolvedValueOnce({
      session_id: 'second-session',
      questions: [linuxQuestion],
      total_questions: 1,
    })
    await beginAssessment(user)
    expect(screen.getByRole('radio', { name: 'Operating system' })).not.toBeChecked()
    expect(loadAssessmentHistory('linux-fundamentals')).toMatchObject({
      status: 'ready',
      attempts: [{ result: { session_id: 'integration-session' } }],
    })
  })

  it('opens the selected historical attempt rather than the newest one', async () => {
    const user = await openAssessment()
    await beginAssessment(user)
    await user.click(screen.getByRole('radio', { name: 'Operating system' }))
    await user.click(screen.getByRole('radio', { name: /^confident/i }))
    await user.click(screen.getByRole('button', { name: 'Review responses' }))
    await user.click(screen.getByRole('button', { name: 'Finish assessment' }))
    await screen.findByText('BACKEND-VERIFIED RESULTS')

    const history = loadAssessmentHistory('linux-fundamentals')
    if (history.status !== 'ready' || !history.attempts[0]) throw new Error('Missing archive')
    const first = history.attempts[0]
    expect(
      archiveAssessment({
        ...first,
        completedAt: new Date(new Date(first.completedAt).getTime() + 60000).toISOString(),
        draft: {
          ...first.draft,
          assessment: { ...first.draft.assessment, session_id: 'later-session' },
        },
        result: { ...first.result, session_id: 'later-session' },
      }),
    ).toBe(true)

    await user.click(
      within(screen.getByRole('navigation', { name: 'Main navigation' })).getByRole('button', {
        name: 'Assessment history',
      }),
    )
    const rows = screen.getAllByRole('article')
    expect(rows).toHaveLength(2)
    await user.click(within(rows[1]!).getByRole('button', { name: 'View this attempt' }))
    expect(await screen.findByText('Selected session: integration-session')).toBeInTheDocument()
    expect(screen.getByText('Canonical subject: linux-fundamentals')).toBeInTheDocument()
  })
})
