import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { MathematicalVisual } from './MathematicalVisual'
import { mathematicalVisualIds } from './mathematical-visual-ids'
import { ConceptDiagram } from './ConceptDiagram'
import { curriculum } from './curriculum'

describe('Mathematical visualizations', () => {
  it('supports 17 distinct specialized visualizations', () => {
    expect(new Set(mathematicalVisualIds).size).toBe(17)
  })

  it.each(mathematicalVisualIds)('renders an accessible figure for %s', (id) => {
    expect(curriculum.lessons.some((lesson) => lesson.concept_id === id)).toBe(true)

    render(<MathematicalVisual conceptId={id} />)

    const image = screen.getByRole('img')

    expect(image).toHaveAccessibleName()
    expect(image.tagName.toLowerCase()).toBe('svg')
  })

  it('preserves the original worked explanation', () => {
    render(<ConceptDiagram conceptId="geo.pythagoras" />)

    expect(screen.getByRole('img')).toBeInTheDocument()
    expect(screen.getByText('Hypotenuse c = 5')).toBeInTheDocument()
  })

  it('does not render unsupported visualizations', () => {
    const { container } = render(<MathematicalVisual conceptId="linux.os" />)

    expect(container).toBeEmptyDOMElement()
  })

  it('rejects inherited object properties', () => {
    const { container } = render(<ConceptDiagram conceptId="constructor" />)

    expect(container).toBeEmptyDOMElement()
  })
})
