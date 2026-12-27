import { z } from 'zod'
import { DiagnosticAssessmentSchema } from '../../schemas/diagnostics'

const DraftAnswerSchema = z.object({
  questionId: z.string().min(1),
  selectedOption: z.number().int().min(0).max(3).optional(),
  confidence: z.enum(['low', 'medium', 'high']).optional(),
})

export const AssessmentDraftSchema = z
  .object({
    version: z.literal(1),
    topicId: z.string().min(1),
    assessment: DiagnosticAssessmentSchema,
    phase: z.enum(['answering', 'submitting', 'completed']),
    index: z.number().int().nonnegative(),
    reviewing: z.boolean(),
    answers: z.record(z.string(), DraftAnswerSchema),
  })
  .superRefine((draft, context) => {
    const questions = draft.assessment.questions

    const questionMap = new Map(questions.map((question) => [question.id, question]))

    function issue(message: string) {
      context.addIssue({
        code: 'custom',
        message,
      })
    }

    if (questionMap.size !== questions.length) {
      issue('Duplicate assessment questions.')
    }

    if (draft.index >= questions.length) {
      issue('Invalid saved question position.')
    }

    for (const [id, answer] of Object.entries(draft.answers)) {
      const question = questionMap.get(id)

      if (!question || answer.questionId !== id) {
        issue('Saved answer references an unknown question.')
        continue
      }

      if (answer.selectedOption !== undefined && answer.selectedOption >= question.options.length) {
        issue('Saved answer option is invalid.')
      }
    }

    if (draft.phase !== 'answering' || draft.reviewing) {
      for (const question of questions) {
        const answer = draft.answers[question.id]

        if (answer?.selectedOption === undefined || answer.confidence === undefined) {
          issue('Complete responses are required.')
        }
      }
    }
  })

export type AssessmentDraft = z.infer<typeof AssessmentDraftSchema>

export type DraftLoadResult =
  | { status: 'missing' }
  | { status: 'unavailable' }
  | { status: 'invalid' }
  | { status: 'ready'; draft: AssessmentDraft }

export function assessmentStorageKey(topicId: string) {
  return `synapse:assessment:v1:${encodeURIComponent(topicId)}`
}

export function loadAssessmentDraft(topicId: string): DraftLoadResult {
  let raw: string | null

  try {
    raw = localStorage.getItem(assessmentStorageKey(topicId))
  } catch {
    return { status: 'unavailable' }
  }

  if (raw === null) {
    return { status: 'missing' }
  }

  try {
    const parsed = AssessmentDraftSchema.safeParse(JSON.parse(raw))

    if (!parsed.success || parsed.data.topicId !== topicId) {
      return { status: 'invalid' }
    }

    return {
      status: 'ready',
      draft: parsed.data,
    }
  } catch {
    return { status: 'invalid' }
  }
}

export function saveAssessmentDraft(draft: AssessmentDraft): boolean {
  const parsed = AssessmentDraftSchema.safeParse(draft)

  if (!parsed.success) return false

  try {
    localStorage.setItem(assessmentStorageKey(parsed.data.topicId), JSON.stringify(parsed.data))

    return true
  } catch {
    return false
  }
}

export function removeAssessmentDraft(topicId: string, sessionId: string): boolean {
  const existing = loadAssessmentDraft(topicId)

  if (existing.status === 'missing') return true

  if (existing.status !== 'ready' || existing.draft.assessment.session_id !== sessionId) {
    return false
  }

  try {
    localStorage.removeItem(assessmentStorageKey(topicId))

    return true
  } catch {
    return false
  }
}
