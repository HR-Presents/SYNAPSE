import { describe, expect, it, vi } from 'vitest'
import {
  assessmentStorageKey,
  loadAssessmentDraft,
  saveAssessmentDraft,
  removeAssessmentDraft,
  type AssessmentDraft,
} from './assessment-storage'

function createDraft(topicId = 'linux-fundamentals'): AssessmentDraft {
  return {
    version: 1,
    topicId,
    assessment: {
      session_id: `${topicId}-session`,
      total_questions: 2,
      questions: [
        {
          id: 'q1',
          concept_id: 'concept-1',
          prompt: 'First question',
          options: ['First answer', 'Second answer'],
        },
        {
          id: 'q2',
          concept_id: 'concept-2',
          prompt: 'Second question',
          options: ['First answer', 'Second answer'],
        },
      ],
    },
    phase: 'answering',
    index: 1,
    reviewing: false,
    answers: {
      q1: {
        questionId: 'q1',
        selectedOption: 0,
        confidence: 'high',
      },
    },
  }
}

describe('Persistent assessment storage', () => {
  it('identifies missing saved assessments', () => {
    expect(loadAssessmentDraft('linux-fundamentals')).toEqual({ status: 'missing' })
  })

  it('restores the complete assessment draft', () => {
    const draft = createDraft()

    expect(saveAssessmentDraft(draft)).toBe(true)

    expect(loadAssessmentDraft(draft.topicId)).toEqual({
      status: 'ready',
      draft,
    })
  })

  it('preserves partially answered questions', () => {
    const draft = createDraft()

    draft.answers.q2 = {
      questionId: 'q2',
      selectedOption: 1,
    }

    expect(saveAssessmentDraft(draft)).toBe(true)

    expect(loadAssessmentDraft(draft.topicId)).toEqual({
      status: 'ready',
      draft,
    })
  })

  it('maintains independent subject progress', () => {
    const linux = createDraft()
    const networking = createDraft('networking-fundamentals')

    networking.index = 0

    expect(saveAssessmentDraft(linux)).toBe(true)
    expect(saveAssessmentDraft(networking)).toBe(true)

    expect(loadAssessmentDraft(linux.topicId)).toEqual({
      status: 'ready',
      draft: linux,
    })

    expect(loadAssessmentDraft(networking.topicId)).toEqual({
      status: 'ready',
      draft: networking,
    })
  })

  it('rejects corrupted JSON without deleting it', () => {
    const key = assessmentStorageKey('linux-fundamentals')

    localStorage.setItem(key, '{invalid')

    expect(loadAssessmentDraft('linux-fundamentals')).toEqual({ status: 'invalid' })

    expect(localStorage.getItem(key)).toBe('{invalid')
  })

  it('rejects an unsupported storage version', () => {
    const draft = createDraft()

    localStorage.setItem(
      assessmentStorageKey(draft.topicId),
      JSON.stringify({ ...draft, version: 99 }),
    )

    expect(loadAssessmentDraft(draft.topicId)).toEqual({
      status: 'invalid',
    })
  })

  it('rejects mismatched subject records', () => {
    localStorage.setItem(
      assessmentStorageKey('networking-fundamentals'),
      JSON.stringify(createDraft()),
    )

    expect(loadAssessmentDraft('networking-fundamentals')).toEqual({ status: 'invalid' })
  })

  it('rejects invalid question positions', () => {
    const draft = createDraft()

    draft.index = 99

    expect(saveAssessmentDraft(draft)).toBe(false)
  })

  it('rejects answers for unknown questions', () => {
    const draft = createDraft()

    draft.answers.unknown = {
      questionId: 'unknown',
      selectedOption: 0,
      confidence: 'high',
    }

    expect(saveAssessmentDraft(draft)).toBe(false)
  })

  it('rejects mismatched answer identifiers', () => {
    const draft = createDraft()

    draft.answers.q1 = {
      questionId: 'q2',
      selectedOption: 0,
      confidence: 'high',
    }

    expect(saveAssessmentDraft(draft)).toBe(false)
  })

  it('rejects unavailable answer options', () => {
    const draft = createDraft()

    draft.answers.q1 = {
      questionId: 'q1',
      selectedOption: 3,
      confidence: 'high',
    }

    expect(saveAssessmentDraft(draft)).toBe(false)
  })

  it('rejects duplicate assessment questions', () => {
    const draft = createDraft()

    draft.assessment.questions[1] = {
      ...draft.assessment.questions[0]!,
    }

    expect(saveAssessmentDraft(draft)).toBe(false)
  })

  it('rejects incomplete submissions', () => {
    const draft = createDraft()

    draft.phase = 'submitting'

    expect(saveAssessmentDraft(draft)).toBe(false)
  })

  it('rejects incomplete completed assessments', () => {
    const draft = createDraft()

    draft.phase = 'completed'

    expect(saveAssessmentDraft(draft)).toBe(false)
  })

  it('rejects incomplete response review', () => {
    const draft = createDraft()

    draft.reviewing = true

    expect(saveAssessmentDraft(draft)).toBe(false)
  })

  it('preserves complete submissions for recovery', () => {
    const draft = createDraft()

    draft.answers.q2 = {
      questionId: 'q2',
      selectedOption: 1,
      confidence: 'medium',
    }

    draft.phase = 'submitting'
    draft.reviewing = true

    expect(saveAssessmentDraft(draft)).toBe(true)

    expect(loadAssessmentDraft(draft.topicId)).toEqual({
      status: 'ready',
      draft,
    })
  })

  it('preserves completed assessment records', () => {
    const draft = createDraft()

    draft.answers.q2 = {
      questionId: 'q2',
      selectedOption: 1,
      confidence: 'medium',
    }

    draft.phase = 'completed'

    expect(saveAssessmentDraft(draft)).toBe(true)

    expect(loadAssessmentDraft(draft.topicId)).toEqual({
      status: 'ready',
      draft,
    })
  })

  it('does not overwrite valid data with invalid data', () => {
    const draft = createDraft()

    expect(saveAssessmentDraft(draft)).toBe(true)

    expect(saveAssessmentDraft({ ...draft, index: 100 })).toBe(false)

    expect(loadAssessmentDraft(draft.topicId)).toEqual({
      status: 'ready',
      draft,
    })
  })

  it('handles unavailable browser storage', () => {
    const spy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('Storage unavailable')
    })

    try {
      expect(loadAssessmentDraft('linux-fundamentals')).toEqual({ status: 'unavailable' })
    } finally {
      spy.mockRestore()
    }
  })

  it('handles storage quota failures', () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('Storage quota exceeded')
    })

    try {
      expect(saveAssessmentDraft(createDraft())).toBe(false)
    } finally {
      spy.mockRestore()
    }
  })

  it('removes only the matching assessment session', () => {
    const draft = createDraft()

    expect(saveAssessmentDraft(draft)).toBe(true)

    expect(removeAssessmentDraft(draft.topicId, 'wrong-session')).toBe(false)

    expect(removeAssessmentDraft(draft.topicId, draft.assessment.session_id)).toBe(true)

    expect(loadAssessmentDraft(draft.topicId)).toEqual({
      status: 'missing',
    })
  })

  it('does not remove another subject assessment', () => {
    const linux = createDraft()
    const networking = createDraft('networking-fundamentals')

    expect(saveAssessmentDraft(linux)).toBe(true)
    expect(saveAssessmentDraft(networking)).toBe(true)

    expect(removeAssessmentDraft(linux.topicId, linux.assessment.session_id)).toBe(true)

    expect(loadAssessmentDraft(networking.topicId)).toEqual({
      status: 'ready',
      draft: networking,
    })
  })
})
