import { z } from 'zod'
import type { components } from '../../contracts/backend'
import { apiRequest } from './client'

type Schemas = components['schemas']

export type LearningPath = Schemas['LearningPath']
export type TutorRequest = Schemas['TutorRequest']
export type TutorResponse = Schemas['TutorResponse']
export type MasteryAssessment = Schemas['MasteryAssessment']
export type MasterySubmit = Schemas['MasterySubmit']
export type MasteryResult = Schemas['MasteryResult']
export type LearnerProgress = Schemas['LearnerProgress']
export type IntelligenceHealth = Schemas['IntelligenceHealthResponse']
export type CurriculumLessons = Schemas['CurriculumLessons']
export type CurriculumLesson = Schemas['CurriculumLesson']

const identifier = z.string().min(1).max(100)

function id(value: string): string {
  return encodeURIComponent(identifier.parse(value))
}

const ratio = z.number().min(0).max(1)
const count = z.number().int().nonnegative()
const strings = z.array(z.string())

const action = z.enum(['relearn', 'correct_misconception', 'reinforce', 'verify'])

const learningPathSchema = z.object({
  session_id: identifier,
  topic_id: identifier,
  strategy: z.literal('evidence_driven_prerequisite_aware'),
  diagnostic_score: ratio,
  total_concepts: count,
  remediation_concepts: count,
  verification_concepts: count,
  estimated_minutes: count,
  next_concept_id: z.string().nullish(),
  steps: z.array(
    z.object({
      position: count,
      concept_id: identifier,
      title: z.string(),
      description: z.string(),
      action,
      priority: z.string(),
      priority_score: z.number(),
      diagnostic_score: ratio,
      average_confidence: ratio,
      prerequisites: strings,
      depends_on: strings,
      reasons: strings,
      objectives: strings,
      misconception_codes: strings,
      estimated_minutes: count,
      verification_required: z.literal(true),
    }),
  ),
})

export const tutorSchema = z.object({
  session_id: identifier,
  topic_id: identifier,
  concept_id: identifier,
  title: z.string(),
  source: z.enum(['local_ai', 'curated']),
  approach: z.enum([
    'foundation_first',
    'misconception_first',
    'guided_reinforcement',
    'independent_practice',
  ]),
  action,
  diagnostic_score: ratio,
  average_confidence: ratio,
  introduction: z.string(),
  content: z.object({
    explanation: z.string().min(1),
    key_points: strings,
    example: z.string(),
    practice_question: z.string(),
    hint: z.string(),
  }),
  corrections: strings,
  objectives: strings,
  prerequisite_reviews: strings,
  fallback_reason: z
    .enum(['ai_disabled', 'inference_unavailable', 'invalid_generation', 'invalid_plan'])
    .nullish(),
  generation: z
    .object({
      provider: z.string(),
      model: z.string(),
      latency_ms: z.number().nonnegative(),
      prompt_tokens: count.nullish(),
      generated_tokens: count.nullish(),
      done_reason: z.string().nullish(),
    })
    .nullish(),
  mastery_verified: z.literal(false),
  verification_required: z.literal(true),
})

const masteryAssessmentSchema = z.object({
  attempt_id: identifier,
  session_id: identifier,
  concept_id: identifier,
  bank_version: z.string(),
  questions: z
    .array(
      z.object({
        id: identifier,
        concept_id: identifier,
        prompt: z.string(),
        options: strings.length(4),
      }),
    )
    .length(5),
  total_questions: z.literal(5),
  passing_score: ratio,
})

const masterySubmitSchema = z
  .object({
    session_id: identifier,
    attempt_id: identifier,
    answers: z
      .array(
        z.object({
          question_id: identifier,
          selected_index: z.number().int().min(0).max(3),
        }),
      )
      .length(5),
  })
  .refine(
    (value) => new Set(value.answers.map((a) => a.question_id)).size === 5,
    'Duplicate assessment answers',
  )

const masteryResultSchema = z
  .object({
    attempt_id: identifier,
    session_id: identifier,
    concept_id: identifier,
    bank_version: z.string(),
    correct: count.max(5),
    total_questions: z.literal(5),
    score: ratio,
    passing_score: ratio,
    passed: z.boolean(),
    mastery_verified: z.boolean(),
    status: z.enum(['mastered', 'review_required']),
    feedback: z
      .array(
        z.object({
          question_id: identifier,
          correct: z.boolean(),
          selected_answer: z.string(),
          correct_answer: z.string(),
          explanation: z.string(),
        }),
      )
      .length(5),
  })
  .refine(
    (value) =>
      value.passed === value.mastery_verified &&
      value.passed === (value.status === 'mastered') &&
      value.passed === value.score >= value.passing_score &&
      Math.abs(value.score - value.correct / 5) < 0.000001,
    'Inconsistent mastery result',
  )

const progressSchema = z.object({
  session_id: identifier,
  topic_id: identifier,
  status: z.enum(['created', 'diagnosing', 'learning', 'completed']),
  diagnostic_completed: z.boolean(),
  diagnostic_answered: count,
  diagnostic_total: count,
  diagnostic_score: ratio.nullish(),
  answered_question_ids: strings,
  total_concepts: count,
  mastered_count: count,
  remaining_count: count,
  mastery_percentage: z.number().min(0).max(100),
  mastered_concepts: strings,
  available_concepts: strings,
  locked_concepts: strings,
  next_concept_id: z.string().nullish(),
  estimated_remaining_minutes: count.nullish(),
  next_action: z.enum([
    'start_diagnostics',
    'continue_diagnostics',
    'learn_concept',
    'resume_mastery',
    'review_concept',
    'completed',
  ]),
  active_attempt_id: z.string().nullish(),
  total_attempts: count,
  passed_attempts: count,
  failed_attempts: count,
  attempts: z.array(
    z.object({
      attempt_id: identifier,
      concept_id: identifier,
      status: z.enum(['active', 'passed', 'failed']),
      score: ratio.nullish(),
      completed_at: z.string().datetime({ offset: true }).nullish(),
    }),
  ),
  revision_schedule: z
    .array(
      z.object({
        concept_id: identifier,
        attempt_id: identifier,
        score: ratio,
        completed_at: z.string().datetime({ offset: true }),
        due_at: z.string().datetime({ offset: true }),
        interval_days: z.number().int().min(0).max(30),
        reason: z.string().min(1),
      }),
    )
    .optional(),
})

const healthSchema = z.object({
  status: z.enum(['available', 'degraded', 'unavailable']),
  provider: z.string(),
  model: z.string(),
  model_available: z.boolean(),
  available_models: strings,
})

function verifySession(expected: string, actual: string): void {
  if (expected !== actual) {
    throw new Error('Response session does not match request.')
  }
}

function verifyConcept(expected: string, actual: string): void {
  if (expected !== actual) {
    throw new Error('Response concept does not match request.')
  }
}

export const learningEngineApi = {
  async getHealth(signal?: AbortSignal) {
    return apiRequest('/health/intelligence', healthSchema, { signal })
  },

  async getLearningPath(sessionId: string, signal?: AbortSignal) {
    const result = await apiRequest(`/learning-path/${id(sessionId)}`, learningPathSchema, {
      signal,
    })
    verifySession(sessionId, result.session_id)
    return result
  },

  async explain(request: TutorRequest, signal?: AbortSignal) {
    const body = z
      .object({
        session_id: identifier,
        concept_id: identifier,
        use_ai: z.boolean().default(true),
      })
      .parse(request)

    const result = await apiRequest('/tutor/explain', tutorSchema, {
      method: 'POST',
      body,
      signal,
      timeoutMs: 75000,
    })

    verifySession(body.session_id, result.session_id)
    verifyConcept(body.concept_id, result.concept_id)

    if (!body.use_ai && result.source !== 'curated') {
      throw new Error('Unexpected AI response in curated mode.')
    }

    return result
  },

  async startMastery(sessionId: string, conceptId: string, signal?: AbortSignal) {
    const result = await apiRequest('/mastery/start', masteryAssessmentSchema, {
      method: 'POST',
      body: {
        session_id: identifier.parse(sessionId),
        concept_id: identifier.parse(conceptId),
      },
      signal,
    })

    verifySession(sessionId, result.session_id)
    verifyConcept(conceptId, result.concept_id)
    return result
  },

  async startRetention(sessionId: string, conceptId: string, signal?: AbortSignal) {
    const result = await apiRequest('/mastery/retention/start', masteryAssessmentSchema, {
      method: 'POST',
      body: {
        session_id: identifier.parse(sessionId),
        concept_id: identifier.parse(conceptId),
      },
      signal,
    })

    verifySession(sessionId, result.session_id)
    verifyConcept(conceptId, result.concept_id)
    return result
  },

  async submitMastery(request: MasterySubmit, signal?: AbortSignal) {
    const body = masterySubmitSchema.parse(request)

    const result = await apiRequest('/mastery/submit', masteryResultSchema, {
      method: 'POST',
      body,
      signal,
    })

    verifySession(body.session_id, result.session_id)

    if (body.attempt_id !== result.attempt_id) {
      throw new Error('Assessment attempt mismatch.')
    }

    return result
  },

  async getMasteryResult(sessionId: string, attemptId: string, signal?: AbortSignal) {
    const result = await apiRequest(
      `/mastery/${id(sessionId)}/attempts/${id(attemptId)}`,
      masteryResultSchema,
      { signal },
    )

    verifySession(sessionId, result.session_id)

    if (attemptId !== result.attempt_id) {
      throw new Error('Assessment attempt mismatch.')
    }

    return result
  },

  async getProgress(sessionId: string, signal?: AbortSignal) {
    const result = await apiRequest(`/progress/${id(sessionId)}`, progressSchema, { signal })

    verifySession(sessionId, result.session_id)
    return result
  },
}
