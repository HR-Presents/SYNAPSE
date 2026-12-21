import { z } from 'zod'

export const TopicSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
})

export const SessionSchema = z.object({
  id: z.string(),
  topic_id: z.string(),
  status: z.string(),
})

export const QuestionSchema = z.object({
  id: z.string(),
  concept_id: z.string(),
  prompt: z.string(),
  options: z.array(z.string()),
})

export const KnowledgeStatusSchema = z.enum(['unknown', 'gap', 'learning', 'mastered'])

export const KnowledgeNodeSchema = z.object({
  id: z.string(),
  label: z.string(),
  mastery: z.number().min(0).max(1),
  status: KnowledgeStatusSchema,
})

export const KnowledgeEdgeSchema = z.object({
  source: z.string(),
  target: z.string(),
  relation: z.literal('prerequisite'),
})

export const KnowledgeGraphSchema = z.object({
  nodes: z.array(KnowledgeNodeSchema),
  edges: z.array(KnowledgeEdgeSchema),
})

export const ApiErrorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
  }),
})
