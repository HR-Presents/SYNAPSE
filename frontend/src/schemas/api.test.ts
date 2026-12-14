import { describe, expect, it } from 'vitest'

import {
  TopicSchema,
  SessionSchema,
  QuestionSchema,
  KnowledgeNodeSchema,
  KnowledgeEdgeSchema,
  KnowledgeGraphSchema,
  ApiErrorSchema,
} from './api'

const node = {
  id: 'linux-processes',
  label: 'Linux processes',
  mastery: 0.5,
  status: 'learning',
}

describe('SYNAPSE API contract', () => {
  it('accepts a valid topic', () => {
    expect(
      TopicSchema.safeParse({
        id: 'linux',
        title: 'Linux fundamentals',
        description: 'Operating system fundamentals',
      }).success,
    ).toBe(true)
  })

  it('rejects an incomplete topic', () => {
    expect(TopicSchema.safeParse({ id: 'linux' }).success).toBe(false)
  })

  it('accepts a valid session', () => {
    expect(
      SessionSchema.safeParse({
        id: 'session-1',
        topic_id: 'linux',
        status: 'active',
      }).success,
    ).toBe(true)
  })

  it('accepts a valid diagnostic question', () => {
    expect(
      QuestionSchema.safeParse({
        id: 'q1',
        concept_id: 'processes',
        prompt: 'What is a process?',
        options: ['A running program', 'A file'],
      }).success,
    ).toBe(true)
  })

  it('accepts valid knowledge mastery', () => {
    expect(KnowledgeNodeSchema.safeParse(node).success).toBe(true)
  })

  it('rejects mastery above one', () => {
    expect(
      KnowledgeNodeSchema.safeParse({
        ...node,
        mastery: 1.1,
      }).success,
    ).toBe(false)
  })

  it('rejects negative mastery', () => {
    expect(
      KnowledgeNodeSchema.safeParse({
        ...node,
        mastery: -0.1,
      }).success,
    ).toBe(false)
  })

  it('rejects unknown knowledge status values', () => {
    expect(
      KnowledgeNodeSchema.safeParse({
        ...node,
        status: 'invalid',
      }).success,
    ).toBe(false)
  })

  it('rejects unsupported edge relations', () => {
    expect(
      KnowledgeEdgeSchema.safeParse({
        source: 'a',
        target: 'b',
        relation: 'invalid',
      }).success,
    ).toBe(false)
  })

  it('accepts an empty knowledge graph', () => {
    expect(
      KnowledgeGraphSchema.safeParse({
        nodes: [],
        edges: [],
      }).success,
    ).toBe(true)
  })

  it('accepts the shared error format', () => {
    expect(
      ApiErrorSchema.safeParse({
        error: {
          code: 'SESSION_NOT_FOUND',
          message: 'Session not found',
        },
      }).success,
    ).toBe(true)
  })
})
