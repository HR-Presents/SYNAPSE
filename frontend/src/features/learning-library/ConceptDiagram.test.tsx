import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { ConceptDiagram } from './ConceptDiagram'
import { conceptDiagrams } from './concept-diagrams'
import { curriculum } from './curriculum'

const completedSubjects = [
  'linux-fundamentals',
  'networking-fundamentals',
  'programming',
  'data-structures',
  'algorithms',
  'algebra',
  'geometry',
  'statistics',
  'physics',
  'chemistry',
  'biology',
]

describe('Educational concept diagrams', () => {
  it('covers every concept in completed visualization subjects', () => {
    for (const topicId of completedSubjects) {
      const lessons = curriculum.lessons.filter((lesson) => lesson.topic_id === topicId)

      expect(lessons).toHaveLength(8)

      for (const lesson of lessons) {
        expect(Object.hasOwn(conceptDiagrams, lesson.concept_id)).toBe(true)
      }
    }
  })

  it('contains at least 88 valid curriculum diagrams', () => {
    const ids = new Set(curriculum.lessons.map((lesson) => lesson.concept_id))

    const entries = Object.entries(conceptDiagrams)

    expect(entries.length).toBeGreaterThanOrEqual(88)
    expect(entries.length).toBeLessThanOrEqual(ids.size)

    for (const [id, diagram] of entries) {
      expect(ids.has(id)).toBe(true)
      expect(diagram.title.trim().length).toBeGreaterThan(0)
      expect(diagram.nodes.length).toBeGreaterThanOrEqual(2)
      expect(diagram.explanation.trim().length).toBeGreaterThan(0)

      for (const node of diagram.nodes) {
        expect(node.trim().length).toBeGreaterThan(0)
      }
    }
  })

  it('renders Linux architecture', () => {
    render(<ConceptDiagram conceptId="linux.os" />)

    expect(screen.getByText('Linux kernel')).toBeInTheDocument()
    expect(screen.getByText('Physical hardware')).toBeInTheDocument()
  })

  it('renders networking explanations', () => {
    render(<ConceptDiagram conceptId="net.dns" />)

    expect(screen.getByText('DNS resolver')).toBeInTheDocument()
  })

  it('renders filesystem branches', () => {
    render(<ConceptDiagram conceptId="linux.filesystem" />)

    expect(screen.getByText('/home')).toBeInTheDocument()
    expect(screen.getByText('/etc')).toBeInTheDocument()
  })

  it('renders nothing for unsupported concepts', () => {
    const { container } = render(<ConceptDiagram conceptId="unknown" />)

    expect(container).toBeEmptyDOMElement()
  })
})

describe('Scientific concept diagrams', () => {
  it.each(
    curriculum.lessons.filter((lesson) =>
      ['physics', 'chemistry', 'biology'].includes(lesson.topic_id),
    ),
  )('renders the scientific diagram for $concept_id', (lesson) => {
    render(<ConceptDiagram conceptId={lesson.concept_id} />)

    const diagram = conceptDiagrams[lesson.concept_id]!

    expect(screen.getByRole('figure', { name: diagram.title })).toBeInTheDocument()

    expect(screen.getByText(diagram.explanation)).toBeInTheDocument()
  })
})

describe('Universal visualization coverage', () => {
  it('provides exactly one diagram for every curriculum concept', () => {
    const expected = curriculum.lessons.map((lesson) => lesson.concept_id).sort()

    const actual = Object.keys(conceptDiagrams).sort()

    expect(expected).toHaveLength(160)
    expect(actual).toEqual(expected)
  })

  it('covers all twenty curriculum subjects', () => {
    const subjects = new Set(curriculum.lessons.map((lesson) => lesson.topic_id))

    expect(subjects.size).toBe(20)

    for (const subject of subjects) {
      const lessons = curriculum.lessons.filter((lesson) => lesson.topic_id === subject)

      expect(lessons).toHaveLength(8)

      for (const lesson of lessons) {
        expect(Object.hasOwn(conceptDiagrams, lesson.concept_id)).toBe(true)
      }
    }
  })

  it.each(curriculum.lessons)('renders the diagram for $concept_id', (lesson) => {
    render(<ConceptDiagram conceptId={lesson.concept_id} />)

    const diagram = conceptDiagrams[lesson.concept_id]!

    expect(screen.getByRole('figure', { name: diagram.title })).toBeInTheDocument()

    expect(screen.getByText(diagram.explanation)).toBeInTheDocument()
  })
})
