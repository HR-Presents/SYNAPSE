import type { MisconceptionReport, ValidatedKnowledgeGraph } from '../../schemas/intelligence'

export const HIGH_CONFIDENCE_THRESHOLD = 0.8

export interface ConceptAnalytics {
  id: string
  label: string
  answered: number
  correct: number
  understanding: number | null
  confidence: number | null
  confidenceGap: number | null
  confidentErrors: number
  lowerConfidenceCorrect: number
  weakPrerequisites: string[]
}

export interface ConfidenceMatrix {
  correctHigh: number
  incorrectHigh: number
  correctLower: number
  incorrectLower: number
}

export interface UnderstandingAnalytics {
  totalAnswers: number
  correctAnswers: number
  understanding: number | null
  confidence: number | null
  confidenceGap: number | null
  calibrationError: number | null
  matrix: ConfidenceMatrix
  concepts: ConceptAnalytics[]
  priorityConcepts: ConceptAnalytics[]
  misconceptionFindings: number
  verifiedMastery: number
}

export function calculateUnderstandingAnalytics(
  graph: ValidatedKnowledgeGraph,
  report: MisconceptionReport,
): UnderstandingAnalytics {
  const evidence = report.evidence

  const matrix: ConfidenceMatrix = {
    correctHigh: 0,
    incorrectHigh: 0,
    correctLower: 0,
    incorrectLower: 0,
  }

  let correctAnswers = 0
  let confidenceTotal = 0
  let calibrationTotal = 0

  for (const answer of evidence) {
    const high = answer.confidence >= HIGH_CONFIDENCE_THRESHOLD

    confidenceTotal += answer.confidence

    calibrationTotal += Math.abs(answer.confidence - Number(answer.correct))

    if (answer.correct) {
      correctAnswers += 1

      if (high) {
        matrix.correctHigh += 1
      } else {
        matrix.correctLower += 1
      }
    } else if (high) {
      matrix.incorrectHigh += 1
    } else {
      matrix.incorrectLower += 1
    }
  }

  const concepts: ConceptAnalytics[] = graph.nodes.map((node) => {
    const answers = evidence.filter((answer) => answer.concept_id === node.id)

    const correct = answers.filter((answer) => answer.correct).length

    const answered = answers.length

    const understanding = answered > 0 ? correct / answered : null

    const confidence =
      answered > 0
        ? answers.reduce((total, answer) => total + answer.confidence, 0) / answered
        : null

    const insight = report.concepts.find((concept) => concept.concept_id === node.id)

    return {
      id: node.id,
      label: node.label,
      answered,
      correct,
      understanding,
      confidence,
      confidenceGap:
        confidence !== null && understanding !== null ? confidence - understanding : null,
      confidentErrors: answers.filter(
        (answer) => !answer.correct && answer.confidence >= HIGH_CONFIDENCE_THRESHOLD,
      ).length,
      lowerConfidenceCorrect: answers.filter(
        (answer) => answer.correct && answer.confidence < HIGH_CONFIDENCE_THRESHOLD,
      ).length,
      weakPrerequisites: [...(insight?.weak_prerequisites ?? [])],
    }
  })

  const priorityConcepts = concepts
    .filter(
      (concept) =>
        concept.answered > 0 &&
        (concept.confidentErrors > 0 ||
          (concept.understanding ?? 1) < 0.7 ||
          concept.weakPrerequisites.length > 0),
    )
    .sort(
      (left, right) =>
        right.confidentErrors - left.confidentErrors ||
        (left.understanding ?? 1) - (right.understanding ?? 1) ||
        right.weakPrerequisites.length - left.weakPrerequisites.length ||
        left.id.localeCompare(right.id),
    )

  const totalAnswers = evidence.length

  const understanding = totalAnswers > 0 ? correctAnswers / totalAnswers : null

  const confidence = totalAnswers > 0 ? confidenceTotal / totalAnswers : null

  return {
    totalAnswers,
    correctAnswers,
    understanding,
    confidence,
    confidenceGap:
      confidence !== null && understanding !== null ? confidence - understanding : null,
    calibrationError: totalAnswers > 0 ? calibrationTotal / totalAnswers : null,
    matrix,
    concepts,
    priorityConcepts,
    misconceptionFindings: report.findings.length,
    verifiedMastery: graph.nodes.filter((node) => node.status === 'mastered').length,
  }
}
