import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { ConceptDiagram } from './ConceptDiagram'
import { conceptDiagrams } from './concept-diagrams'
import { curriculum } from './curriculum'

describe('Educational concept diagrams', () => {
  it('covers every existing curriculum concept', () => {
    for (const lesson of curriculum.lessons) {
      expect(conceptDiagrams[lesson.concept_id]).toBeDefined()
    }
  })

  it('contains sixteen concept diagrams', () => {
    expect(Object.keys(conceptDiagrams)).toHaveLength(16)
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
