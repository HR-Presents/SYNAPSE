import { describe, expect, it } from 'vitest'
import {
  AnswerEvidenceSchema,
  ConceptInsightSchema,
  MisconceptionFindingSchema,
  MisconceptionReportSchema,
  ValidatedKnowledgeGraphSchema,
} from './intelligence'

const node = {
  id: 'linux.os',
  label: 'Operating system',
  mastery: 0.5,
  status: 'learning',
}

const secondNode = {
  ...node,
  id: 'linux.shell',
  label: 'Shell',
}

const edge = {
  source: node.id,
  target: secondNode.id,
  relation: 'prerequisite',
}

const graph = {
  nodes: [node, secondNode],
  edges: [edge],
}

const insight = {
  concept_id: node.id,
  answered: 1,
  correct: 0,
  score: 0,
  knowledge_gaps: 0,
  suspected_misconceptions: 1,
  fragile_understanding: 0,
  weak_prerequisites: [],
}

const evidence = {
  question_id: 'linux.os.q1',
  concept_id: node.id,
  selected_answer: 'Text editor',
  correct_answer: 'Operating system',
  correct: false,
  confidence: 0.9,
  classification: 'suspected_misconception',
  misconception_code: 'os-purpose',
  correction: 'An operating system manages system resources.',
}

const finding = {
  code: 'os-purpose',
  label: 'Operating system purpose',
  concept_ids: [node.id],
  evidence_count: 1,
  high_confidence_count: 1,
  average_confidence: 0.9,
  strength: 'limited',
  question_ids: [evidence.question_id],
  corrections: [evidence.correction],
}

const report = {
  session_id: 'test-session',
  topic_id: 'linux-fundamentals',
  total_answers: 1,
  findings: [finding],
  concepts: [insight],
  evidence: [evidence],
}

describe('Validated knowledge graph', () => {
  it('accepts a valid prerequisite graph', () => {
    expect(ValidatedKnowledgeGraphSchema.safeParse(graph).success).toBe(true)
  })

  it('rejects duplicate nodes', () => {
    expect(
      ValidatedKnowledgeGraphSchema.safeParse({
        ...graph,
        nodes: [node, node],
      }).success,
    ).toBe(false)
  })

  it('rejects dangling relationships', () => {
    expect(
      ValidatedKnowledgeGraphSchema.safeParse({
        ...graph,
        edges: [{ ...edge, target: 'missing' }],
      }).success,
    ).toBe(false)
  })

  it('rejects self-referencing prerequisites', () => {
    expect(
      ValidatedKnowledgeGraphSchema.safeParse({
        ...graph,
        edges: [{ ...edge, target: node.id }],
      }).success,
    ).toBe(false)
  })

  it('rejects duplicate relationships', () => {
    expect(
      ValidatedKnowledgeGraphSchema.safeParse({
        ...graph,
        edges: [edge, edge],
      }).success,
    ).toBe(false)
  })

  it('rejects circular prerequisites', () => {
    expect(
      ValidatedKnowledgeGraphSchema.safeParse({
        ...graph,
        edges: [edge, { ...edge, source: secondNode.id, target: node.id }],
      }).success,
    ).toBe(false)
  })

  it('rejects invalid mastery values', () => {
    expect(
      ValidatedKnowledgeGraphSchema.safeParse({
        ...graph,
        nodes: [{ ...node, mastery: 1.5 }, secondNode],
      }).success,
    ).toBe(false)
  })

  it('rejects unknown concept statuses', () => {
    expect(
      ValidatedKnowledgeGraphSchema.safeParse({
        ...graph,
        nodes: [{ ...node, status: 'verified' }, secondNode],
      }).success,
    ).toBe(false)
  })

  it('rejects empty node labels', () => {
    expect(
      ValidatedKnowledgeGraphSchema.safeParse({
        ...graph,
        nodes: [{ ...node, label: ' ' }, secondNode],
      }).success,
    ).toBe(false)
  })
})

describe('Misconception intelligence', () => {
  it('accepts a valid evidence report', () => {
    expect(MisconceptionReportSchema.safeParse(report).success).toBe(true)
  })

  it('accepts evidence without a misconception code', () => {
    expect(
      AnswerEvidenceSchema.safeParse({
        ...evidence,
        misconception_code: undefined,
      }).success,
    ).toBe(true)
  })

  it('rejects invalid confidence', () => {
    expect(
      AnswerEvidenceSchema.safeParse({
        ...evidence,
        confidence: 1.2,
      }).success,
    ).toBe(false)
  })

  it('rejects unknown evidence classifications', () => {
    expect(
      AnswerEvidenceSchema.safeParse({
        ...evidence,
        classification: 'invented',
      }).success,
    ).toBe(false)
  })

  it('rejects impossible concept counts', () => {
    expect(
      ConceptInsightSchema.safeParse({
        ...insight,
        correct: 2,
      }).success,
    ).toBe(false)
  })

  it('rejects impossible misconception counts', () => {
    expect(
      MisconceptionFindingSchema.safeParse({
        ...finding,
        high_confidence_count: 2,
      }).success,
    ).toBe(false)
  })

  it('rejects inconsistent report totals', () => {
    expect(
      MisconceptionReportSchema.safeParse({
        ...report,
        total_answers: 2,
      }).success,
    ).toBe(false)
  })

  it('rejects duplicate evidence', () => {
    expect(
      MisconceptionReportSchema.safeParse({
        ...report,
        total_answers: 2,
        evidence: [evidence, evidence],
      }).success,
    ).toBe(false)
  })

  it('rejects duplicate concept insights', () => {
    expect(
      MisconceptionReportSchema.safeParse({
        ...report,
        concepts: [insight, insight],
      }).success,
    ).toBe(false)
  })

  it('rejects evidence for unknown concepts', () => {
    expect(
      MisconceptionReportSchema.safeParse({
        ...report,
        evidence: [{ ...evidence, concept_id: 'missing' }],
      }).success,
    ).toBe(false)
  })

  it('rejects findings with unknown question references', () => {
    expect(
      MisconceptionReportSchema.safeParse({
        ...report,
        findings: [{ ...finding, question_ids: ['missing'] }],
      }).success,
    ).toBe(false)
  })

  it('rejects findings with unknown concept references', () => {
    expect(
      MisconceptionReportSchema.safeParse({
        ...report,
        findings: [{ ...finding, concept_ids: ['missing'] }],
      }).success,
    ).toBe(false)
  })
})
