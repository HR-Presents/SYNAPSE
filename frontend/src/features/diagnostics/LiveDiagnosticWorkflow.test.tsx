import { cleanup, render, screen, within } from '@testing-library/react'
import { loadAssessmentHistory } from './assessment-history'
import { loadAssessmentDraft, saveAssessmentDraft } from './assessment-storage'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { LiveDiagnosticWorkflow } from './LiveDiagnosticWorkflow'
import { learningApi } from '../../services/api/learning'
import { intelligenceApi } from '../../services/api/intelligence'

vi.mock('../../services/api/learning', () => ({
  learningApi: {
    createSession: vi.fn(),
    startDiagnostic: vi.fn(),
    submitAnswer: vi.fn(),
    getResults: vi.fn(),
  },
}))

vi.mock('../../services/api/intelligence', () => ({
  intelligenceApi: { getMisconceptions: vi.fn() },
}))

vi.mock('../intelligence/IntelligenceWorkspace', () => ({
  IntelligenceWorkspace: ({
    sessionId,
    topicId,
    topicTitle,
    motionEnabled,
    onExit,
  }: {
    sessionId: string
    topicId: string
    topicTitle: string
    motionEnabled?: boolean
    onExit: () => void
  }) => (
    <section aria-label="Knowledge intelligence workspace">
      <h2>{topicTitle}</h2>
      <p>Session: {sessionId}</p>
      <p>Subject: {topicId}</p>
      <p>Motion: {String(motionEnabled)}</p>
      <button type="button" onClick={onExit}>
        Back to assessment results
      </button>
    </section>
  ),
}))

const session = {
  id: 'session-1',
  topic_id: 'linux-fundamentals',
  status: 'created' as const,
  created_at: '2026-12-15T10:00:00Z',
}

const assessment = {
  session_id: 'session-1',
  questions: [
    {
      id: 'linux.os.q1',
      concept_id: 'linux.os',
      prompt: 'What manages hardware and system resources?',
      options: ['Operating system', 'Text editor'],
    },
  ],
  total_questions: 1,
}

const receipt = {
  session_id: 'session-1',
  question_id: 'linux.os.q1',
  accepted: true,
  answered: 1,
  total_questions: 1,
  completed: true,
}

const result = {
  session_id: 'session-1',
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
}

beforeEach(() => {
  vi.mocked(learningApi.createSession).mockReset()
  vi.mocked(learningApi.startDiagnostic).mockReset()
  vi.mocked(learningApi.submitAnswer).mockReset()
  vi.mocked(learningApi.getResults).mockReset()

  vi.mocked(learningApi.createSession).mockResolvedValue(session)

  vi.mocked(learningApi.startDiagnostic).mockResolvedValue(assessment)

  vi.mocked(learningApi.submitAnswer).mockResolvedValue(receipt)

  vi.mocked(learningApi.getResults).mockResolvedValue(result)
})

function setup(topicId = 'linux') {
  const user = userEvent.setup()
  const onExit = vi.fn()

  render(
    <LiveDiagnosticWorkflow topicId={topicId} topicTitle="Linux fundamentals" onExit={onExit} />,
  )

  return { user, onExit }
}

async function begin(user: ReturnType<typeof userEvent.setup>) {
  await user.click(
    screen.getByRole('button', {
      name: 'Begin live assessment',
    }),
  )

  await screen.findByText(assessment.questions[0]!.prompt)
}

async function finish(user: ReturnType<typeof userEvent.setup>) {
  await user.click(
    screen.getByRole('radio', {
      name: 'Operating system',
    }),
  )

  await user.click(
    screen.getByRole('radio', {
      name: /^Confident/,
    }),
  )

  await user.click(
    screen.getByRole('button', {
      name: 'Review responses',
    }),
  )

  await user.click(
    screen.getByRole('button', {
      name: 'Finish assessment',
    }),
  )
}

describe('Live diagnostic workflow', () => {
  it('waits for explicit assessment consent', () => {
    setup()

    expect(learningApi.createSession).not.toHaveBeenCalled()
  })

  it('requests canonical backend subjects', async () => {
    const { user } = setup()

    await begin(user)

    expect(learningApi.createSession).toHaveBeenCalledWith(
      'linux-fundamentals',
      expect.any(AbortSignal),
    )
  })

  it('renders actual backend questions', async () => {
    const { user } = setup()

    await begin(user)

    expect(screen.getByText(assessment.questions[0]!.prompt)).toBeInTheDocument()

    expect(screen.getByText('Your responses will be evaluated by SYNAPSE.')).toBeInTheDocument()
  })

  it('submits responses and displays backend results', async () => {
    const { user } = setup()

    await begin(user)
    await finish(user)

    expect(await screen.findByText('BACKEND-VERIFIED RESULTS')).toBeInTheDocument()

    expect(learningApi.submitAnswer).toHaveBeenCalledWith(
      {
        session_id: 'session-1',
        question_id: 'linux.os.q1',
        selected_index: 0,
        confidence: 0.9,
      },
      expect.any(AbortSignal),
    )

    expect(
      within(
        screen.getByRole('region', {
          name: 'Diagnostic result summary',
        }),
      ).getByText('100%', { selector: 'strong' }),
    ).toBeInTheDocument()
  })

  it('handles unavailable backend connections', async () => {
    vi.mocked(learningApi.createSession).mockRejectedValue(new Error('Backend unavailable'))

    const { user } = setup()

    await user.click(
      screen.getByRole('button', {
        name: 'Begin live assessment',
      }),
    )

    expect(await screen.findByRole('alert')).toHaveTextContent('Backend unavailable')
  })

  it('rejects mismatched assessment sessions', async () => {
    vi.mocked(learningApi.startDiagnostic).mockResolvedValue({
      ...assessment,
      session_id: 'incorrect-session',
    })

    const { user } = setup()

    await user.click(
      screen.getByRole('button', {
        name: 'Begin live assessment',
      }),
    )

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Assessment session verification failed.',
    )
  })

  it('does not display fabricated results after failure', async () => {
    vi.mocked(learningApi.submitAnswer).mockRejectedValue(new Error('Connection interrupted'))

    const { user } = setup()

    await begin(user)
    await finish(user)

    expect(await screen.findByRole('alert')).toHaveTextContent('Connection interrupted')

    expect(learningApi.getResults).not.toHaveBeenCalled()

    expect(screen.queryByText('BACKEND-VERIFIED RESULTS')).not.toBeInTheDocument()
  })

  it('rejects incomplete backend results', async () => {
    vi.mocked(learningApi.getResults).mockResolvedValue({
      ...result,
      completed: false,
    })

    const { user } = setup()

    await begin(user)
    await finish(user)

    expect(await screen.findByRole('alert')).toHaveTextContent('Diagnostic results are incomplete.')
  })

  it('does not expose intelligence before verified results', async () => {
    const { user } = setup()

    expect(
      screen.queryByRole('button', {
        name: 'Explore my knowledge map',
      }),
    ).not.toBeInTheDocument()

    await begin(user)

    expect(
      screen.queryByRole('button', {
        name: 'Explore my knowledge map',
      }),
    ).not.toBeInTheDocument()
  })

  it('passes the verified session and canonical subject to intelligence', async () => {
    const { user } = setup()

    await begin(user)
    await finish(user)

    await user.click(
      await screen.findByRole('button', {
        name: 'Explore my knowledge map',
      }),
    )

    expect(
      await screen.findByRole('region', {
        name: 'Knowledge intelligence workspace',
      }),
    ).toBeInTheDocument()

    expect(screen.getByText('Session: session-1')).toBeInTheDocument()
    expect(screen.getByText('Subject: linux-fundamentals')).toBeInTheDocument()
    expect(screen.getByText('Motion: true')).toBeInTheDocument()

    expect(learningApi.createSession).toHaveBeenCalledOnce()
  })

  it('preserves completed results and restores focus after intelligence navigation', async () => {
    const { user } = setup()

    await begin(user)
    await finish(user)

    await user.click(
      await screen.findByRole('button', {
        name: 'Explore my knowledge map',
      }),
    )

    await screen.findByRole('region', {
      name: 'Knowledge intelligence workspace',
    })

    await user.click(
      screen.getByRole('button', {
        name: 'Back to assessment results',
      }),
    )

    expect(await screen.findByText('BACKEND-VERIFIED RESULTS')).toBeInTheDocument()

    expect(
      within(
        screen.getByRole('region', {
          name: 'Diagnostic result summary',
        }),
      ).getByText('100%', { selector: 'strong' }),
    ).toBeInTheDocument()

    expect(
      screen.getByRole('button', {
        name: 'Explore my knowledge map',
      }),
    ).toHaveFocus()

    expect(learningApi.createSession).toHaveBeenCalledOnce()
    expect(learningApi.submitAnswer).toHaveBeenCalledOnce()
    expect(learningApi.getResults).toHaveBeenCalledOnce()
  })

  it('restores unfinished responses after reopening the workspace', async () => {
    const { user } = setup()

    await begin(user)

    await user.click(screen.getByRole('radio', { name: 'Operating system' }))

    await user.click(screen.getByRole('radio', { name: /^Confident/ }))

    expect(loadAssessmentDraft('linux-fundamentals')).toMatchObject({
      status: 'ready',
      draft: {
        phase: 'answering',
        answers: {
          'linux.os.q1': {
            questionId: 'linux.os.q1',
            selectedOption: 0,
            confidence: 'high',
          },
        },
      },
    })

    cleanup()

    setup()

    expect(screen.getByRole('radio', { name: 'Operating system' })).toBeChecked()

    expect(screen.getByRole('radio', { name: /^Confident/ })).toBeChecked()

    expect(learningApi.createSession).toHaveBeenCalledOnce()
    expect(learningApi.submitAnswer).not.toHaveBeenCalled()
  })

  it('returns to the learning workspace', async () => {
    const { user, onExit } = setup()

    await user.click(
      screen.getByRole('button', {
        name: 'Return to workspace',
      }),
    )

    expect(onExit).toHaveBeenCalledOnce()
  })
  it('offers a retake directly after reopening a completed assessment', async () => {
    const { user } = setup()
    await begin(user)
    await finish(user)
    await screen.findByText('BACKEND-VERIFIED RESULTS')
    cleanup()

    const reopened = setup()
    await reopened.user.click(screen.getByRole('button', { name: 'Retake assessment' }))
    expect(screen.getByRole('button', { name: 'Begin live assessment' })).toBeInTheDocument()
    expect(learningApi.getResults).toHaveBeenCalledOnce()

    vi.mocked(learningApi.createSession).mockRejectedValueOnce(new Error('Server unavailable'))
    await reopened.user.click(screen.getByRole('button', { name: 'Begin live assessment' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Server unavailable')
    expect(loadAssessmentDraft('linux-fundamentals')).toMatchObject({
      status: 'ready',
      draft: { phase: 'completed', assessment: { session_id: 'session-1' } },
    })
    expect(loadAssessmentHistory('linux-fundamentals')).toMatchObject({
      status: 'ready',
      attempts: [{ result: { session_id: 'session-1' } }],
    })
  })

  it('does not restart from zero after a submission error', async () => {
    vi.mocked(learningApi.submitAnswer).mockRejectedValueOnce(new Error('Connection interrupted'))
    const { user } = setup()
    await begin(user)
    await finish(user)
    await screen.findByRole('alert')
    await user.click(screen.getByRole('button', { name: 'Retry assessment' }))
    expect(screen.getByRole('button', { name: 'Recover saved assessment' })).toBeInTheDocument()
    expect(learningApi.createSession).toHaveBeenCalledOnce()
    expect(loadAssessmentDraft('linux-fundamentals')).toMatchObject({
      status: 'ready',
      draft: { phase: 'submitting' },
    })
  })

  it('resumes only unsubmitted responses after verifying accepted server evidence', async () => {
    const second = { ...assessment.questions[0]!, id: 'linux.os.q2' }
    expect(
      saveAssessmentDraft({
        version: 1,
        topicId: 'linux-fundamentals',
        phase: 'submitting',
        index: 1,
        reviewing: true,
        assessment: {
          ...assessment,
          total_questions: 2,
          questions: [assessment.questions[0]!, second],
        },
        answers: {
          'linux.os.q1': { questionId: 'linux.os.q1', selectedOption: 0, confidence: 'high' },
          'linux.os.q2': { questionId: 'linux.os.q2', selectedOption: 1, confidence: 'medium' },
        },
      }),
    ).toBe(true)

    vi.mocked(learningApi.getResults)
      .mockResolvedValueOnce({ ...result, completed: false, total_questions: 2 })
      .mockResolvedValueOnce({
        ...result,
        total_questions: 2,
        answered: 2,
        score: 0.5,
        concepts: [{ ...result.concepts[0]!, answered: 2, total: 2, score: 0.5 }],
      })
    vi.mocked(intelligenceApi.getMisconceptions).mockResolvedValueOnce({
      session_id: 'session-1',
      topic_id: 'linux-fundamentals',
      total_answers: 1,
      findings: [],
      concepts: [
        {
          concept_id: 'linux.os',
          answered: 1,
          correct: 1,
          score: 1,
          knowledge_gaps: 0,
          suspected_misconceptions: 0,
          fragile_understanding: 0,
          weak_prerequisites: [],
        },
      ],
      evidence: [
        {
          question_id: 'linux.os.q1',
          concept_id: 'linux.os',
          selected_answer: 'Operating system',
          correct_answer: 'Operating system',
          correct: true,
          confidence: 0.9,
          classification: 'strong_diagnostic_evidence',
          correction: 'The operating system manages resources.',
        },
      ],
    })
    vi.mocked(learningApi.submitAnswer).mockResolvedValueOnce({
      ...receipt,
      question_id: 'linux.os.q2',
      answered: 2,
      total_questions: 2,
    })

    const { user } = setup()
    await user.click(screen.getByRole('button', { name: 'Recover saved assessment' }))
    expect(await screen.findByText('BACKEND-VERIFIED RESULTS')).toBeInTheDocument()
    expect(learningApi.submitAnswer).toHaveBeenCalledOnce()
    expect(learningApi.submitAnswer).toHaveBeenCalledWith(
      { session_id: 'session-1', question_id: 'linux.os.q2', selected_index: 1, confidence: 0.6 },
      expect.any(AbortSignal),
    )
    expect(learningApi.createSession).not.toHaveBeenCalled()
  })
})
