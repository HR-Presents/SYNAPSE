import { z } from 'zod'
import { TopicSchema } from '../../schemas/api'
import {
  LearningSessionSchema,
  DiagnosticAssessmentSchema,
  DiagnosticAnswerRequestSchema,
  DiagnosticReceiptSchema,
  DiagnosticResultSchema,
  type DiagnosticAnswerRequest,
} from '../../schemas/diagnostics'
import { apiRequest } from './client'
import { endpoints } from './endpoints'

export const learningApi = {
  listTopics(signal?: AbortSignal) {
    return apiRequest(endpoints.topics, z.array(TopicSchema), { signal })
  },

  createSession(topicId: string, signal?: AbortSignal) {
    return apiRequest(endpoints.sessions, LearningSessionSchema, {
      method: 'POST',
      body: { topic_id: z.string().min(1).parse(topicId) },
      signal,
    })
  },

  getSession(sessionId: string, signal?: AbortSignal) {
    return apiRequest(endpoints.session(sessionId), LearningSessionSchema, { signal })
  },

  startDiagnostic(sessionId: string, signal?: AbortSignal) {
    return apiRequest(endpoints.diagnosticsStart, DiagnosticAssessmentSchema, {
      method: 'POST',
      body: { session_id: z.string().min(1).parse(sessionId) },
      signal,
    })
  },

  submitAnswer(answer: DiagnosticAnswerRequest, signal?: AbortSignal) {
    return apiRequest(endpoints.diagnosticsAnswer, DiagnosticReceiptSchema, {
      method: 'POST',
      body: DiagnosticAnswerRequestSchema.parse(answer),
      signal,
    })
  },

  getResults(sessionId: string, signal?: AbortSignal) {
    return apiRequest(endpoints.diagnosticsResults(sessionId), DiagnosticResultSchema, { signal })
  },
}
