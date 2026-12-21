import { describe, expect, it, vi } from 'vitest'
import {
  archiveAssessment,
  assessmentHistoryKey,
  loadAssessmentHistory,
  summarizeAssessmentHistory,
  compareConceptProgress,
  type ArchivedAssessment,
} from './assessment-history'

function attempt(
  id = 'session-1',
  score = 1,
  topicId = 'linux-fundamentals',
  completedAt = '2026-12-17T10:00:00Z',
): ArchivedAssessment {
  const correct = score === 1 ? 1 : 0

  return {
    version: 1,
    completedAt,
    draft: {
      version: 1,
      topicId,
      phase: 'completed',
      index: 0,
      reviewing: true,
      assessment: {
        session_id: id,
        total_questions: 1,
        questions: [
          {
            id: 'q1',
            concept_id: 'concept-1',
            prompt: 'Example assessment question',
            options: ['Answer A', 'Answer B'],
          },
        ],
      },
      answers: {
        q1: {
          questionId: 'q1',
          selectedOption: correct ? 0 : 1,
          confidence: 'high',
        },
      },
    },
    result: {
      session_id: id,
      completed: true,
      answered: 1,
      correct,
      total_questions: 1,
      score,
      concepts: [
        {
          concept_id: 'concept-1',
          answered: 1,
          correct,
          total: 1,
          score,
          average_confidence: 0.9,
        },
      ],
    },
  }
}

describe('Persistent assessment history', () => {
  it('returns an empty history for a new subject', () => {
    expect(loadAssessmentHistory('linux-fundamentals')).toEqual({
      status: 'ready',
      attempts: [],
    })
  })

  it('preserves a completed assessment', () => {
    const record = attempt()

    expect(archiveAssessment(record)).toBe(true)

    expect(loadAssessmentHistory(record.draft.topicId)).toEqual({
      status: 'ready',
      attempts: [record],
    })
  })

  it('preserves previous attempts when another is archived', () => {
    const first = attempt('session-1', 0)
    const second = attempt('session-2', 1, first.draft.topicId, '2026-12-17T11:00:00Z')

    expect(archiveAssessment(first)).toBe(true)
    expect(archiveAssessment(second)).toBe(true)

    expect(loadAssessmentHistory(first.draft.topicId)).toEqual({
      status: 'ready',
      attempts: [first, second],
    })
  })

  it('does not duplicate an existing session', () => {
    const record = attempt()

    expect(archiveAssessment(record)).toBe(true)
    expect(archiveAssessment(record)).toBe(true)

    expect(loadAssessmentHistory(record.draft.topicId)).toEqual({
      status: 'ready',
      attempts: [record],
    })
  })

  it('rejects conflicting results for an archived session', () => {
    expect(archiveAssessment(attempt())).toBe(true)
    expect(archiveAssessment(attempt('session-1', 0))).toBe(false)
  })

  it('rejects unfinished assessments', () => {
    const record = attempt()

    record.draft.phase = 'answering'

    expect(archiveAssessment(record)).toBe(false)
  })

  it('rejects incomplete backend results', () => {
    const record = attempt()

    record.result.completed = false

    expect(archiveAssessment(record)).toBe(false)
  })

  it('rejects mismatched session identifiers', () => {
    const record = attempt()

    record.result.session_id = 'wrong-session'

    expect(archiveAssessment(record)).toBe(false)
  })

  it('rejects inconsistent diagnostic scores', () => {
    const record = attempt()

    record.result.score = 0.5

    expect(archiveAssessment(record)).toBe(false)
  })

  it('isolates history by subject', () => {
    const linux = attempt()
    const networking = attempt('network-session', 1, 'networking-fundamentals')

    expect(archiveAssessment(linux)).toBe(true)
    expect(archiveAssessment(networking)).toBe(true)

    expect(loadAssessmentHistory(linux.draft.topicId)).toEqual({
      status: 'ready',
      attempts: [linux],
    })

    expect(loadAssessmentHistory(networking.draft.topicId)).toEqual({
      status: 'ready',
      attempts: [networking],
    })
  })

  it('protects corrupted history from being overwritten', () => {
    const key = assessmentHistoryKey('linux-fundamentals')

    localStorage.setItem(key, 'invalid-json')

    expect(archiveAssessment(attempt())).toBe(false)
    expect(localStorage.getItem(key)).toBe('invalid-json')
  })

  it('handles storage quota failures', () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('Storage unavailable')
    })

    try {
      expect(archiveAssessment(attempt())).toBe(false)
    } finally {
      spy.mockRestore()
    }
  })

  it('calculates improvement from actual assessment scores', () => {
    const first = attempt('session-1', 0)
    const latest = attempt('session-2', 1, first.draft.topicId, '2026-12-17T11:00:00Z')

    expect(summarizeAssessmentHistory([latest, first])).toEqual({
      attemptCount: 2,
      firstScore: 0,
      latestScore: 1,
      bestScore: 1,
      improvementPercentagePoints: 100,
    })
  })

  it('reports declining performance without hiding it', () => {
    const first = attempt('session-1', 1)
    const latest = attempt('session-2', 0, first.draft.topicId, '2026-12-17T11:00:00Z')

    expect(summarizeAssessmentHistory([first, latest])?.improvementPercentagePoints).toBe(-100)
  })

  it('compares matching concepts across attempts', () => {
    const first = attempt('session-1', 0)
    const latest = attempt('session-2', 1)

    expect(compareConceptProgress(first, latest)).toEqual([
      {
        conceptId: 'concept-1',
        firstScore: 0,
        latestScore: 1,
        improvementPercentagePoints: 100,
      },
    ])
  })

  it('does not compare unrelated subjects', () => {
    expect(
      compareConceptProgress(attempt(), attempt('network-session', 1, 'networking-fundamentals')),
    ).toEqual([])
  })

  it('does not fabricate progress for an empty history', () => {
    expect(summarizeAssessmentHistory([])).toBeNull()
  })
})
