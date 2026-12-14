import type { z } from 'zod'

import type {
  TopicSchema,
  SessionSchema,
  QuestionSchema,
  KnowledgeStatusSchema,
  KnowledgeNodeSchema,
  KnowledgeEdgeSchema,
  KnowledgeGraphSchema,
  ApiErrorSchema,
} from '../schemas/api'

export type Topic = z.infer<typeof TopicSchema>
export type Session = z.infer<typeof SessionSchema>
export type Question = z.infer<typeof QuestionSchema>

export type KnowledgeStatus = z.infer<typeof KnowledgeStatusSchema>

export type KnowledgeNode = z.infer<typeof KnowledgeNodeSchema>

export type KnowledgeEdge = z.infer<typeof KnowledgeEdgeSchema>

export type KnowledgeGraph = z.infer<typeof KnowledgeGraphSchema>

export type ApiError = z.infer<typeof ApiErrorSchema>
