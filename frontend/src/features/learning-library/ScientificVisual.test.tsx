import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { ScientificVisual } from './ScientificVisual'
import { ConceptDiagram } from './ConceptDiagram'

describe('Scientific illustrations', () => {
  it.each([
    ['phys.acceleration', /velocity-time graph/i],
    ['phys.forces', /six newton net force/i],
    ['phys.waves', /wavelength and amplitude/i],
    ['phys.electricity', /three ohm resistor/i],
  ] as const)('renders an accessible illustration for %s', (id, name) => {
    render(<ScientificVisual conceptId={id} />)

    expect(screen.getByRole('img', { name })).toBeInTheDocument()
  })

  it('preserves the original educational explanation', () => {
    render(<ConceptDiagram conceptId="phys.forces" />)

    expect(screen.getByRole('figure', { name: 'Newton’s second law' })).toBeInTheDocument()

    expect(screen.getByRole('img', { name: /six newton net force/i })).toBeInTheDocument()

    expect(screen.getByText('Result: 3 m/s²')).toBeInTheDocument()
  })

  it('does not render unsupported illustrations', () => {
    const { container } = render(<ScientificVisual conceptId="unknown" />)

    expect(container).toBeEmptyDOMElement()
  })

  it('rejects inherited object keys', () => {
    const { container } = render(<ScientificVisual conceptId="constructor" />)

    expect(container).toBeEmptyDOMElement()
  })
})

describe('Chemistry and biology illustrations', () => {
  it.each([
    ['chem.atoms', /carbon-12 atom/i],
    ['chem.bonding', /ionic attraction and covalent/i],
    ['chem.reactions', /balanced reaction/i],
    ['chem.rates', /reaction energy profile/i],
    ['bio.cells', /simplified animal cell/i],
    ['bio.membranes', /simple diffusion/i],
    ['bio.dna', /DNA double helix/i],
    ['bio.inheritance', /Punnett square/i],
  ] as const)('renders the curriculum illustration for %s', (id, name) => {
    render(<ConceptDiagram conceptId={id} />)

    expect(screen.getByRole('img', { name })).toBeInTheDocument()
  })

  it('shows the correct balanced chemical equation', () => {
    render(<ScientificVisual conceptId="chem.reactions" />)

    expect(screen.getByText('2H₂ + O₂ → 2H₂O')).toBeInTheDocument()
  })

  it('shows complementary DNA base pairing', () => {
    render(<ScientificVisual conceptId="bio.dna" />)

    expect(screen.getByText('A — T')).toBeInTheDocument()
    expect(screen.getByText('G — C')).toBeInTheDocument()
  })

  it('shows correct Mendelian genotype probabilities', () => {
    render(<ScientificVisual conceptId="bio.inheritance" />)

    expect(screen.getByText('25% AA · 50% Aa · 25% aa')).toBeInTheDocument()
  })
})
