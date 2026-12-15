import { z } from 'zod'
import { KnowledgeGraphSchema } from './api'

const identifier = z.string().min(1)
const count = z.number().int().nonnegative()
const ratio = z.number().min(0).max(1)

export const ValidatedKnowledgeGraphSchema = KnowledgeGraphSchema.superRefine((graph, context) => {
  const ids = new Set<string>()
  const edges = new Set<string>()
  const adjacency = new Map<string, string[]>()

  function issue(message: string) {
    context.addIssue({ code: 'custom', message })
  }

  for (const node of graph.nodes) {
    if (!node.id.trim() || !node.label.trim()) {
      issue('Knowledge nodes require an identifier and label')
    }

    if (ids.has(node.id)) {
      issue(`Duplicate knowledge node: ${node.id}`)
    }

    ids.add(node.id)
    adjacency.set(node.id, [])
  }

  for (const edge of graph.edges) {
    if (!ids.has(edge.source) || !ids.has(edge.target)) {
      issue('Knowledge edge references an unknown concept')
      continue
    }

    if (edge.source === edge.target) {
      issue('A concept cannot be its own prerequisite')
      continue
    }

    const key = JSON.stringify([edge.source, edge.target])

    if (edges.has(key)) {
      issue('Duplicate prerequisite relationship')
    }

    edges.add(key)
    adjacency.get(edge.source)!.push(edge.target)
  }

  const visiting = new Set<string>()
  const visited = new Set<string>()

  function visit(id: string): boolean {
    if (visiting.has(id)) return false
    if (visited.has(id)) return true

    visiting.add(id)

    for (const target of adjacency.get(id) ?? []) {
      if (!visit(target)) return false
    }

    visiting.delete(id)
    visited.add(id)
    return true
  }

  for (const id of ids) {
    if (!visit(id)) {
      issue('Circular prerequisite relationship detected')
      break
    }
  }
})

export const EvidenceClassificationSchema = z.enum([
  'knowledge_gap',
  'possible_misconception',
  'suspected_misconception',
  'fragile_understanding',
  'correct_understanding',
  'strong_diagnostic_evidence',
  'uncertain_error',
])

export const AnswerEvidenceSchema = z.strictObject({
  question_id: identifier,
  concept_id: identifier,
  selected_answer: z.string(),
  correct_answer: z.string(),
  correct: z.boolean(),
  confidence: ratio,
  classification: EvidenceClassificationSchema,
  misconception_code: identifier.nullable().optional(),
  correction: z.string(),
})

export const ConceptInsightSchema = z
  .strictObject({
    concept_id: identifier,
    answered: count,
    correct: count,
    score: ratio,
    knowledge_gaps: count,
    suspected_misconceptions: count,
    fragile_understanding: count,
    weak_prerequisites: z.array(identifier),
  })
  .refine((data) => data.correct <= data.answered, {
    message: 'Invalid concept evidence counts',
  })

export const MisconceptionFindingSchema = z
  .strictObject({
    code: identifier,
    label: identifier,
    concept_ids: z.array(identifier),
    evidence_count: count,
    high_confidence_count: count,
    average_confidence: ratio,
    strength: z.enum(['limited', 'moderate', 'strong']),
    question_ids: z.array(identifier),
    corrections: z.array(z.string()),
  })
  .refine((data) => data.high_confidence_count <= data.evidence_count, {
    message: 'Invalid misconception confidence counts',
  })

export const MisconceptionReportSchema = z
  .strictObject({
    session_id: identifier,
    topic_id: identifier,
    total_answers: count,
    findings: z.array(MisconceptionFindingSchema),
    concepts: z.array(ConceptInsightSchema),
    evidence: z.array(AnswerEvidenceSchema),
  })
  .superRefine((report, context) => {
    const conceptIds = new Set(report.concepts.map((concept) => concept.concept_id))

    const questionIds = new Set(report.evidence.map((answer) => answer.question_id))

    function issue(message: string) {
      context.addIssue({ code: 'custom', message })
    }

    if (conceptIds.size !== report.concepts.length) {
      issue('Duplicate concept insights')
    }

    if (questionIds.size !== report.evidence.length) {
      issue('Duplicate diagnostic evidence')
    }

    if (report.total_answers !== report.evidence.length) {
      issue('Diagnostic evidence count mismatch')
    }

    for (const answer of report.evidence) {
      if (!conceptIds.has(answer.concept_id)) {
        issue('Evidence references an unknown concept')
      }
    }

    for (const finding of report.findings) {
      if (finding.concept_ids.some((id) => !conceptIds.has(id))) {
        issue('Misconception references an unknown concept')
      }

      if (finding.question_ids.some((id) => !questionIds.has(id))) {
        issue('Misconception references unknown diagnostic evidence')
      }
    }
  })

export type ValidatedKnowledgeGraph = z.infer<typeof ValidatedKnowledgeGraphSchema>

export type MisconceptionReport = z.infer<typeof MisconceptionReportSchema>

export type ConceptInsight = z.infer<typeof ConceptInsightSchema>

export type AnswerEvidence = z.infer<typeof AnswerEvidenceSchema>

export type MisconceptionFinding = z.infer<typeof MisconceptionFindingSchema>
