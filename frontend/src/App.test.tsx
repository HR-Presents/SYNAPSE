import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import App from './App'

describe('SYNAPSE learning workspace', () => {
  it('renders the product heading', () => {
    render(<App />)

    expect(
      screen.getByRole('heading', {
        name: /your learning journey/i,
      }),
    ).toBeInTheDocument()
  })

  it('displays both initial learning domains', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'My subjects' }))

    expect(
      screen.getByRole('button', {
        name: /open subject: linux fundamentals/i,
      }),
    ).toBeInTheDocument()

    expect(
      screen.getByRole('button', {
        name: /open subject: networking fundamentals/i,
      }),
    ).toBeInTheDocument()
  })

  it('opens a subject directly from the library', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'My subjects' }))
    await user.click(screen.getByRole('button', { name: /open subject: linux fundamentals/i }))
    expect(await screen.findByRole('region', { name: 'Learning workspace' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Operating System Basics' })).toBeInTheDocument()
  })

  it('filters subjects and clears filters', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'My subjects' }))
    await user.type(screen.getByRole('searchbox', { name: 'Search subjects' }), 'networking')
    expect(
      screen.getByRole('button', { name: /open subject: networking fundamentals/i }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /open subject: linux fundamentals/i }),
    ).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Clear filters' }))
    expect(
      screen.getByRole('button', { name: /open subject: linux fundamentals/i }),
    ).toBeInTheDocument()
  })

  it('allows animation to be paused', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: /motion: on/i }))

    expect(screen.getByRole('button', { name: /motion: off/i })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
  })

  it('clearly identifies the development preview', () => {
    render(<App />)

    expect(
      screen.getByText('Discover your strengths and build deeper understanding.'),
    ).toBeInTheDocument()
  })
})
