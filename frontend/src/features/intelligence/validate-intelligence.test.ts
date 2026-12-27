import { describe, expect, it } from 'vitest'
import { validateIntelligenceEvidence } from './validate-intelligence'

import type { ValidatedKnowledgeGraph, MisconceptionReport } from '../../schemas/intelligence'

function createGraph(): ValidatedKnowledgeGraph {
  return {
    nodes: [
      {
        id: 'linux.os',
        label: 'Operating System Basics',
        mastery: 0,
        status: 'gap',
      },
      {
        id: 'linux.shell',
        label: 'Shell Fundamentals',
        mastery: 1,
        status: 'learning',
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
}

function createReport(): MisconceptionReport {
  return {
    session_id: 'session-1',
    topic_id: 'linux-fundamentals',
    total_answers: 2,
    findings: [],
    concepts: [
      {
        concept_id: 'linux.os',
        answered: 1,
        correct: 0,
        score: 0,
        knowledge_gaps: 1,
        suspected_misconceptions: 0,
        fragile_understanding: 0,
        weak_prerequisites: [],
      },
      {
        concept_id: 'linux.shell',
        answered: 1,
        correct: 1,
        score: 1,
        knowledge_gaps: 0,
        suspected_misconceptions: 0,
        fragile_understanding: 0,
        weak_prerequisites: ['linux.os'],
      },
    ],
    evidence: [
      {
        question_id: 'linux.os.q1',
        concept_id: 'linux.os',
        selected_answer: 'Text editor',
        correct_answer: 'Operating system',
        correct: false,
        confidence: 0.25,
        classification: 'knowledge_gap',
        misconception_code: null,
        correction: 'An operating system manages system resources.',
      },
      {
        question_id: 'linux.shell.q1',
        concept_id: 'linux.shell',
        selected_answer: 'Command interpreter',
        correct_answer: 'Command interpreter',
        correct: true,
        confidence: 0.9,
        classification: 'correct_understanding',
        misconception_code: null,
        correction: 'A shell interprets commands.',
      },
    ],
  }
}

function validate(graph = createGraph(), report = createReport()) {
  return validateIntelligenceEvidence(graph, report, 'session-1', 'linux-fundamentals')
}

describe('Intelligence evidence integrity', () => {
  it('accepts consistent graph and diagnostic evidence', () => {
    expect(() => validate()).not.toThrow()
  })

  it('rejects evidence from another session', () => {
    const report = createReport()
    report.session_id = 'another-session'

    expect(() => validate(createGraph(), report)).toThrow('Diagnostic session mismatch.')
  })

  it('rejects evidence from another subject', () => {
    const report = createReport()
    report.topic_id = 'networking-fundamentals'

    expect(() => validate(createGraph(), report)).toThrow('Diagnostic subject mismatch.')
  })

  it('rejects concepts missing from the graph', () => {
    const report = createReport()
    report.concepts[0]!.concept_id = 'unknown.concept'

    expect(() => validate(createGraph(), report)).toThrow(
      'Diagnostic evidence references an unknown concept.',
    )
  })

  it('rejects unknown weak prerequisites', () => {
    const report = createReport()
    report.concepts[1]!.weak_prerequisites = ['unknown.prerequisite']

    expect(() => validate(createGraph(), report)).toThrow(
      'Diagnostic evidence references an unknown prerequisite.',
    )
  })

  it('rejects inconsistent answer totals', () => {
    const report = createReport()
    report.concepts[0]!.answered = 2

    expect(() => validate(createGraph(), report)).toThrow(
      'Concept evidence totals are inconsistent.',
    )
  })

  it('rejects inconsistent correct answer totals', () => {
    const report = createReport()
    report.concepts[0]!.correct = 1

    expect(() => validate(createGraph(), report)).toThrow(
      'Concept evidence totals are inconsistent.',
    )
  })

  it('rejects missing answer evidence', () => {
    const report = createReport()
    report.evidence = report.evidence.slice(0, 1)

    expect(() => validate(createGraph(), report)).toThrow(
      'Concept evidence totals are inconsistent.',
    )
  })

  it('rejects unexpected extra answer evidence', () => {
    const report = createReport()

    report.evidence.push({
      ...report.evidence[0]!,
      question_id: 'linux.os.q2',
    })

    expect(() => validate(createGraph(), report)).toThrow(
      'Concept evidence totals are inconsistent.',
    )
  })

  it('rejects answers referencing unknown concepts', () => {
    const report = createReport()

    report.evidence.push({
      ...report.evidence[0]!,
      question_id: 'unknown.q1',
      concept_id: 'unknown.concept',
    })

    expect(() => validate(createGraph(), report)).toThrow(
      'Answer evidence references an unknown concept.',
    )
  })

  it('rejects answers without corresponding concept insights', () => {
    const report = createReport()
    report.concepts = report.concepts.slice(0, 1)

    expect(() => validate(createGraph(), report)).toThrow(
      'Answer evidence references an unknown concept.',
    )
  })

  it('does not mutate graph or report data', () => {
    const graph = createGraph()
    const report = createReport()

    const originalGraph = JSON.stringify(graph)
    const originalReport = JSON.stringify(report)

    validate(graph, report)

    expect(JSON.stringify(graph)).toBe(originalGraph)
    expect(JSON.stringify(report)).toBe(originalReport)
  })

  it('accepts consistent evidence in a different order', () => {
    const graph = createGraph()
    const report = createReport()

    graph.nodes.reverse()
    report.concepts.reverse()
    report.evidence.reverse()

    expect(() => validate(graph, report)).not.toThrow()
  })

  it('does not require diagnostic success to validate evidence', () => {
    const graph = createGraph()
    const report = createReport()

    graph.nodes[1]!.mastery = 0
    graph.nodes[1]!.status = 'gap'

    report.concepts[1]!.correct = 0
    report.concepts[1]!.score = 0
    report.concepts[1]!.knowledge_gaps = 1

    report.evidence[1]!.correct = false
    report.evidence[1]!.selected_answer = 'Text editor'
    report.evidence[1]!.classification = 'knowledge_gap'
    report.evidence[1]!.confidence = 0.25

    expect(() => validate(graph, report)).not.toThrow()
  })
})
