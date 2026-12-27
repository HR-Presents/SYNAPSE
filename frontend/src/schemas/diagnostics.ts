import { z } from 'zod'
import { QuestionSchema } from './api'

const identifier = z.string().min(1)
const count = z.number().int().nonnegative()
const ratio = z.number().min(0).max(1)

export const LearningSessionSchema = z.object({
  id: identifier,
  topic_id: identifier,
  status: z.enum(['created', 'diagnosing', 'learning', 'completed']),
  created_at: z.iso.datetime({ offset: true }),
})

export const DiagnosticAssessmentSchema = z
  .object({
    session_id: identifier,
    questions: z
      .array(
        QuestionSchema.extend({
          options: z.array(z.string().min(1)).min(2).max(4),
        }),
      )
      .min(1),
    total_questions: count,
  })
  .refine((data) => data.questions.length === data.total_questions, {
    message: 'Diagnostic question count mismatch',
  })

export const DiagnosticAnswerRequestSchema = z.object({
  session_id: identifier,
  question_id: identifier,
  selected_index: z.number().int().min(0).max(3),
  confidence: ratio,
})

export const DiagnosticReceiptSchema = z.object({
  session_id: identifier,
  question_id: identifier,
  accepted: z.boolean(),
  answered: count,
  total_questions: count,
  completed: z.boolean(),
})

export const ConceptAssessmentSchema = z.object({
  concept_id: identifier,
  answered: count,
  correct: count,
  total: count,
  score: ratio,
  average_confidence: ratio,
})

export const DiagnosticResultSchema = z
  .object({
    session_id: identifier,
    answered: count,
    correct: count,
    total_questions: count,
    completed: z.boolean(),
    score: ratio,
    concepts: z.array(ConceptAssessmentSchema),
  })
  .refine((data) => data.correct <= data.answered && data.answered <= data.total_questions, {
    message: 'Invalid diagnostic result counts',
  })

export type LearningSession = z.infer<typeof LearningSessionSchema>

export type DiagnosticAssessment = z.infer<typeof DiagnosticAssessmentSchema>

export type DiagnosticAnswerRequest = z.infer<typeof DiagnosticAnswerRequestSchema>

export type DiagnosticReceipt = z.infer<typeof DiagnosticReceiptSchema>

export type DiagnosticResult = z.infer<typeof DiagnosticResultSchema>
