import { describe, expect, it } from 'vitest'

import { calculateUnderstandingAnalytics } from './understanding-analytics'

import type {
  AnswerEvidence,
  MisconceptionReport,
  ValidatedKnowledgeGraph,
} from '../../schemas/intelligence'

const graph: ValidatedKnowledgeGraph = {
  nodes: [
    {
      id: 'linux.os',
      label: 'Operating System Basics',
      mastery: 0.5,
      status: 'gap',
    },
    {
      id: 'linux.shell',
      label: 'Shell Fundamentals',
      mastery: 0.5,
      status: 'learning',
    },
    {
      id: 'linux.filesystem',
      label: 'Filesystem',
      mastery: 0,
      status: 'unknown',
    },
  ],
  edges: [
    {
      source: 'linux.os',
      target: 'linux.shell',
      relation: 'prerequisite',
    },
  ],
}

function answer(
  id: string,
  conceptId: string,
  correct: boolean,
  confidence: number,
): AnswerEvidence {
  return {
    question_id: id,
    concept_id: conceptId,
    selected_answer: correct ? 'Correct' : 'Incorrect',
    correct_answer: 'Correct',
    correct,
    confidence,
    classification: correct ? 'correct_understanding' : 'uncertain_error',
    correction: 'Review the concept.',
  }
}

function makeReport(evidence: AnswerEvidence[]): MisconceptionReport {
  const concepts = graph.nodes
    .map((node) => {
      const answers = evidence.filter((item) => item.concept_id === node.id)

      const correct = answers.filter((item) => item.correct).length

      return {
        concept_id: node.id,
        answered: answers.length,
        correct,
        score: answers.length > 0 ? correct / answers.length : 0,
        knowledge_gaps: 0,
        suspected_misconceptions: 0,
        fragile_understanding: 0,
        weak_prerequisites: [],
      }
    })
    .filter((concept) => concept.answered > 0)

  return {
    session_id: 'analytics-session',
    topic_id: 'linux-fundamentals',
    total_answers: evidence.length,
    findings: [],
    concepts,
    evidence,
  }
}

const mixed = makeReport([
  answer('q1', 'linux.os', true, 0.9),
  answer('q2', 'linux.os', false, 0.9),
  answer('q3', 'linux.shell', true, 0.25),
  answer('q4', 'linux.shell', false, 0.25),
])

describe('Understanding analytics engine', () => {
  it('counts actual submitted evidence', () => {
    const result = calculateUnderstandingAnalytics(graph, mixed)

    expect(result.totalAnswers).toBe(4)
    expect(result.correctAnswers).toBe(2)
  })

  it('calculates overall understanding', () => {
    expect(calculateUnderstandingAnalytics(graph, mixed).understanding).toBe(0.5)
  })

  it('calculates average confidence', () => {
    expect(calculateUnderstandingAnalytics(graph, mixed).confidence).toBeCloseTo(0.575)
  })

  it('calculates the confidence gap', () => {
    expect(calculateUnderstandingAnalytics(graph, mixed).confidenceGap).toBeCloseTo(0.075)
  })

  it('calculates answer-level calibration error', () => {
    expect(calculateUnderstandingAnalytics(graph, mixed).calibrationError).toBeCloseTo(0.5)
  })

  it('classifies all four confidence quadrants', () => {
    expect(calculateUnderstandingAnalytics(graph, mixed).matrix).toEqual({
      correctHigh: 1,
      incorrectHigh: 1,
      correctLower: 1,
      incorrectLower: 1,
    })
  })

  it('includes the high confidence boundary', () => {
    const report = makeReport([
      answer('q1', 'linux.os', false, 0.8),
      answer('q2', 'linux.os', false, 0.79),
    ])

    const result = calculateUnderstandingAnalytics(graph, report)

    expect(result.matrix.incorrectHigh).toBe(1)
    expect(result.matrix.incorrectLower).toBe(1)
  })

  it('does not lose answers between quadrants', () => {
    const result = calculateUnderstandingAnalytics(graph, mixed)

    const total = Object.values(result.matrix).reduce((sum, count) => sum + count, 0)

    expect(total).toBe(result.totalAnswers)
  })

  it('calculates concept-level understanding', () => {
    const result = calculateUnderstandingAnalytics(graph, mixed)

    expect(result.concepts[0]?.understanding).toBe(0.5)
    expect(result.concepts[1]?.understanding).toBe(0.5)
  })

  it('calculates concept-level confidence', () => {
    const result = calculateUnderstandingAnalytics(graph, mixed)

    expect(result.concepts[0]?.confidence).toBeCloseTo(0.9)
    expect(result.concepts[1]?.confidence).toBeCloseTo(0.25)
  })

  it('distinguishes unassessed concepts from zero scores', () => {
    const result = calculateUnderstandingAnalytics(graph, mixed)

    expect(result.concepts[2]?.answered).toBe(0)
    expect(result.concepts[2]?.understanding).toBeNull()
    expect(result.concepts[2]?.confidence).toBeNull()
  })

  it('prioritizes confident incorrect responses', () => {
    const result = calculateUnderstandingAnalytics(graph, mixed)

    expect(result.priorityConcepts[0]?.id).toBe('linux.os')
    expect(result.priorityConcepts[0]?.confidentErrors).toBe(1)
  })

  it('identifies correct lower-confidence responses', () => {
    const result = calculateUnderstandingAnalytics(graph, mixed)

    expect(result.concepts[1]?.lowerConfidenceCorrect).toBe(1)
  })

  it('does not prioritize unassessed concepts', () => {
    const result = calculateUnderstandingAnalytics(graph, mixed)

    expect(result.priorityConcepts.some((concept) => concept.id === 'linux.filesystem')).toBe(false)
  })

  it('preserves backend prerequisite evidence', () => {
    const report = makeReport([answer('q1', 'linux.shell', true, 0.9)])

    report.concepts[0]!.weak_prerequisites = ['linux.os']

    const result = calculateUnderstandingAnalytics(graph, report)

    expect(result.priorityConcepts[0]?.id).toBe('linux.shell')

    expect(result.priorityConcepts[0]?.weakPrerequisites).toEqual(['linux.os'])
  })

  it('handles empty evidence without fabricated scores', () => {
    const result = calculateUnderstandingAnalytics(graph, makeReport([]))

    expect(result.understanding).toBeNull()
    expect(result.confidence).toBeNull()
    expect(result.confidenceGap).toBeNull()
    expect(result.calibrationError).toBeNull()
    expect(result.priorityConcepts).toEqual([])
  })

  it('handles completely incorrect evidence', () => {
    const result = calculateUnderstandingAnalytics(
      graph,
      makeReport([answer('q1', 'linux.os', false, 0.9)]),
    )

    expect(result.understanding).toBe(0)
    expect(result.matrix.incorrectHigh).toBe(1)
  })

  it('does not award mastery for correct diagnostics', () => {
    const result = calculateUnderstandingAnalytics(
      graph,
      makeReport([answer('q1', 'linux.os', true, 1)]),
    )

    expect(result.understanding).toBe(1)
    expect(result.verifiedMastery).toBe(0)
  })

  it('counts only backend-declared mastered concepts', () => {
    const masteredGraph: ValidatedKnowledgeGraph = {
      ...graph,
      nodes: graph.nodes.map((node, index) =>
        index === 0 ? { ...node, mastery: 1, status: 'mastered' } : node,
      ),
    }

    expect(calculateUnderstandingAnalytics(masteredGraph, mixed).verifiedMastery).toBe(1)
  })

  it('does not mutate backend evidence or graph data', () => {
    const before = JSON.stringify({ graph, mixed })

    calculateUnderstandingAnalytics(graph, mixed)

    expect(JSON.stringify({ graph, mixed })).toBe(before)
  })

  it('produces stable aggregate results regardless of answer order', () => {
    const reversed = {
      ...mixed,
      evidence: [...mixed.evidence].reverse(),
    }

    const original = calculateUnderstandingAnalytics(graph, mixed)

    const reordered = calculateUnderstandingAnalytics(graph, reversed)

    expect(reordered.matrix).toEqual(original.matrix)

    expect(reordered.confidence).toBeCloseTo(original.confidence!)

    expect(reordered.priorityConcepts.map((item) => item.id)).toEqual(
      original.priorityConcepts.map((item) => item.id),
    )
  })
})
