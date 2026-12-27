import { z } from 'zod'
import { apiRequest } from '../../services/api/client'

export const Reply = z.object({
  answer: z.string(),
  reference_ids: z.array(z.string()),
  source: z.enum(['local_ai', 'curated']),
  fallback_reason: z.string().nullable(),
  latency_ms: z.number().nullable(),
})
export const Turn = Reply.extend({ question: z.string() })
export type ChatTurn = z.infer<typeof Turn>
const Report = z.object({
  sessions: z.array(
    z.object({
      session_label: z.string(),
      topic_id: z.string(),
      diagnostic_answered: z.number(),
      diagnostic_total: z.number(),
      diagnostic_score: z.number().nullable(),
      average_confidence: z.number().nullable(),
      misconception_findings: z.number().nullable(),
      mastered_count: z.number(),
      total_concepts: z.number(),
      passed_attempts: z.number(),
      failed_attempts: z.number(),
      active_attempts: z.number(),
    }),
  ),
  unavailable_count: z.number(),
  interpretation: z.string(),
})
export type EvaluationReport = z.infer<typeof Report>

export const studioApi = {
  ask: (
    body: {
      topic_id: string
      concept_id: string
      question: string
      session_id: string | null
      use_ai: boolean
      history: { question: string; answer: string }[]
    },
    signal: AbortSignal,
  ) =>
    apiRequest('/studio/ask', Reply, {
      method: 'POST',
      body,
      signal,
      timeoutMs: 70000,
    }),
  evaluate: (session_ids: string[], signal: AbortSignal) =>
    apiRequest('/studio/evaluation', Report, {
      method: 'POST',
      body: { consent: true, session_ids },
      signal,
    }),
}
