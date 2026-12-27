import { z } from 'zod'
import {
  MisconceptionReportSchema,
  ValidatedKnowledgeGraphSchema,
} from '../../schemas/intelligence'
import { apiRequest } from './client'
import { endpoints } from './endpoints'

const sessionIdentifier = z.string().min(1).max(100)

export const intelligenceApi = {
  getKnowledgeGraph(sessionId: string, signal?: AbortSignal) {
    const id = sessionIdentifier.parse(sessionId)

    return apiRequest(endpoints.knowledgeGraph(id), ValidatedKnowledgeGraphSchema, { signal })
  },

  async getMisconceptions(sessionId: string, signal?: AbortSignal) {
    const id = sessionIdentifier.parse(sessionId)

    const report = await apiRequest(
      `/misconceptions/${encodeURIComponent(id)}`,
      MisconceptionReportSchema,
      { signal },
    )

    if (report.session_id !== id) {
      throw new Error('Misconception session verification failed.')
    }

    return report
  },
}
