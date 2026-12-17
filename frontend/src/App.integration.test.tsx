import { within, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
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

    expect(screen.getByRole('heading', { name: /knowledge,\s*connected/i })).toBeInTheDocument()

    expect(screen.getByRole('button', { name: /start assessment/i })).toHaveFocus()
  })
})
