import { afterEach, describe, expect, it, vi } from 'vitest'
import { learningApi } from './learning'
import {
  DiagnosticAnswerRequestSchema,
  DiagnosticAssessmentSchema,
  DiagnosticResultSchema,
} from '../../schemas/diagnostics'

const session = {
  id: 'session-1',
  topic_id: 'linux-fundamentals',
  status: 'created',
  created_at: '2026-12-15T10:00:00Z',
}

const assessment = {
  session_id: 'session-1',
  questions: [
    {
      id: 'question-1',
      concept_id: 'linux.os',
      prompt: 'What manages system resources?',
      options: ['Operating system', 'Text document'],
    },
  ],
  total_questions: 1,
}

const answer = {
  session_id: 'session-1',
  question_id: 'question-1',
  selected_index: 0,
  confidence: 0.9,
}

const receipt = {
  session_id: 'session-1',
  question_id: 'question-1',
  accepted: true,
  answered: 1,
  total_questions: 1,
  completed: true,
}

const results = {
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

function mockResponse(payload: unknown, status = 200) {
  const fetchMock = vi.fn().mockResolvedValue(
    new Response(JSON.stringify(payload), {
      status,
      headers: { 'Content-Type': 'application/json' },
    }),
  )

  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('Live learning API contracts', () => {
  it('retrieves available backend topics', async () => {
    mockResponse([
      {
        id: 'linux-fundamentals',
        title: 'Linux Fundamentals',
        description: 'Linux operating system concepts.',
      },
    ])

    expect(await learningApi.listTopics()).toHaveLength(1)
  })

  it('creates a persistent learning session', async () => {
    const fetchMock = mockResponse(session, 201)

    expect(await learningApi.createSession('linux-fundamentals')).toEqual(session)

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/sessions'),
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          topic_id: 'linux-fundamentals',
        }),
      }),
    )
  })

  it('retrieves an existing session', async () => {
    mockResponse(session)

    expect(await learningApi.getSession('session-1')).toEqual(session)
  })

  it('retrieves backend diagnostic questions', async () => {
    mockResponse(assessment)

    expect(await learningApi.startDiagnostic('session-1')).toEqual(assessment)
  })

  it('submits answers to the backend', async () => {
    const fetchMock = mockResponse(receipt)

    expect(await learningApi.submitAnswer(answer)).toEqual(receipt)

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/diagnostics/answer'),
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify(answer),
      }),
    )
  })

  it('retrieves verified diagnostic results', async () => {
    mockResponse(results)

    expect(await learningApi.getResults('session-1')).toEqual(results)
  })

  it('rejects inconsistent question counts', () => {
    expect(
      DiagnosticAssessmentSchema.safeParse({
        ...assessment,
        total_questions: 2,
      }).success,
    ).toBe(false)
  })

  it('rejects invalid confidence values', () => {
    expect(
      DiagnosticAnswerRequestSchema.safeParse({
        ...answer,
        confidence: 1.5,
      }).success,
    ).toBe(false)
  })

  it('rejects invalid answer indices', () => {
    expect(
      DiagnosticAnswerRequestSchema.safeParse({
        ...answer,
        selected_index: 4,
      }).success,
    ).toBe(false)
  })

  it('rejects impossible result counts', () => {
    expect(
      DiagnosticResultSchema.safeParse({
        ...results,
        correct: 2,
      }).success,
    ).toBe(false)
  })

  it('rejects scores outside the valid range', () => {
    expect(
      DiagnosticResultSchema.safeParse({
        ...results,
        score: 1.5,
      }).success,
    ).toBe(false)
  })

  it('does not fabricate results during backend failure', async () => {
    mockResponse({ detail: 'Unavailable' }, 503)

    await expect(learningApi.getResults('session-1')).rejects.toMatchObject({
      status: 503,
    })
  })
})
