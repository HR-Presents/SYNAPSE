import { beforeEach, describe, expect, it, vi } from 'vitest'
import { tutorSchema } from '../../services/api/learning-engine'
import { loadTutorExplanation, saveTutorExplanation } from './tutor-storage'

const session = 'session-one'
const concept = 'linux.os'

function explanation() {
  return tutorSchema.parse({
    session_id: session,
    topic_id: 'linux-fundamentals',
    concept_id: concept,
    title: 'Operating system basics',
    source: 'local_ai',
    approach: 'foundation_first',
    action: 'relearn',
    diagnostic_score: 0.25,
    average_confidence: 0.5,
    introduction: 'Review the foundations.',
    content: {
      explanation: 'An operating system manages hardware and software resources.',
      key_points: ['Resource management'],
      example: 'Running an application',
      practice_question: 'What manages system resources?',
      hint: 'Consider the operating system.',
    },
    corrections: [],
    objectives: ['Understand resource management'],
    prerequisite_reviews: [],
    fallback_reason: null,
    generation: {
      provider: 'ollama',
      model: 'qwen3.5:4b',
      latency_ms: 1200,
      prompt_tokens: 300,
      generated_tokens: 80,
      done_reason: 'stop',
    },
    mastery_verified: false,
    verification_required: true,
  })
}

describe('Persistent tutor explanations', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
  })

  it('returns null when no explanation exists', () => {
    expect(loadTutorExplanation(session, concept)).toBeNull()
  })

  it('restores the complete saved explanation', () => {
    const original = explanation()

    expect(saveTutorExplanation(session, concept, original)).toBe(true)
    expect(loadTutorExplanation(session, concept)).toEqual(original)
  })

  it('preserves actual AI attribution', () => {
    saveTutorExplanation(session, concept, explanation())

    const restored = loadTutorExplanation(session, concept)

    expect(restored?.source).toBe('local_ai')
    expect(restored?.generation?.model).toBe('qwen3.5:4b')
  })

  it('isolates different learning sessions', () => {
    saveTutorExplanation(session, concept, explanation())

    expect(loadTutorExplanation('session-two', concept)).toBeNull()
  })

  it('isolates different concepts', () => {
    saveTutorExplanation(session, concept, explanation())

    expect(loadTutorExplanation(session, 'linux.shell')).toBeNull()
  })

  it('rejects mismatched session identities', () => {
    expect(saveTutorExplanation('session-two', concept, explanation())).toBe(false)
  })

  it('rejects mismatched concept identities', () => {
    expect(saveTutorExplanation(session, 'linux.shell', explanation())).toBe(false)
  })

  it('rejects corrupted saved content', () => {
    localStorage.setItem(`synapse:tutor:v1:${session}:${concept}`, '{invalid-json')

    expect(loadTutorExplanation(session, concept)).toBeNull()
  })

  it('never restores a fabricated mastery claim', () => {
    localStorage.setItem(
      `synapse:tutor:v1:${session}:${concept}`,
      JSON.stringify({
        ...explanation(),
        mastery_verified: true,
      }),
    )

    expect(loadTutorExplanation(session, concept)).toBeNull()
  })

  it('handles unavailable browser storage', () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('Storage unavailable')
    })

    try {
      expect(saveTutorExplanation(session, concept, explanation())).toBe(false)
    } finally {
      spy.mockRestore()
    }
  })

  it('replaces an explanation only with valid content', () => {
    const original = explanation()

    saveTutorExplanation(session, concept, original)

    const updated = {
      ...original,
      introduction: 'Updated explanation',
    }

    expect(saveTutorExplanation(session, concept, updated)).toBe(true)
    expect(loadTutorExplanation(session, concept)).toEqual(updated)
  })

  it('preserves curated fallback attribution', () => {
    const curated = tutorSchema.parse({
      ...explanation(),
      source: 'curated',
      fallback_reason: 'inference_unavailable',
      generation: null,
    })

    expect(saveTutorExplanation(session, concept, curated)).toBe(true)
    expect(loadTutorExplanation(session, concept)).toEqual(curated)
  })
})
