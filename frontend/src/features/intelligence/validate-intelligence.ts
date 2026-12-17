import type { ValidatedKnowledgeGraph, MisconceptionReport } from '../../schemas/intelligence'

export function validateIntelligenceEvidence(
  graph: ValidatedKnowledgeGraph,
  report: MisconceptionReport,
  sessionId: string,
  topicId: string,
) {
  if (report.session_id !== sessionId) {
    throw new Error('Diagnostic session mismatch.')
  }

  if (report.topic_id !== topicId) {
    throw new Error('Diagnostic subject mismatch.')
  }

  const graphIds = new Set(graph.nodes.map((node) => node.id))

  const reportIds = new Set(report.concepts.map((concept) => concept.concept_id))

  for (const concept of report.concepts) {
    if (!graphIds.has(concept.concept_id)) {
      throw new Error('Diagnostic evidence references an unknown concept.')
    }

    for (const prerequisite of concept.weak_prerequisites) {
      if (!graphIds.has(prerequisite)) {
        throw new Error('Diagnostic evidence references an unknown prerequisite.')
      }
    }

    const answers = report.evidence.filter((answer) => answer.concept_id === concept.concept_id)

    const correct = answers.filter((answer) => answer.correct).length

    if (answers.length !== concept.answered || correct !== concept.correct) {
      throw new Error('Concept evidence totals are inconsistent.')
    }
  }

  for (const answer of report.evidence) {
    if (!graphIds.has(answer.concept_id) || !reportIds.has(answer.concept_id)) {
      throw new Error('Answer evidence references an unknown concept.')
    }
  }
}
