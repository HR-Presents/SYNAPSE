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
        name: /linux fundamentals/i,
      }),
    ).toBeInTheDocument()

    expect(
      screen.getByRole('button', {
        name: /networking fundamentals/i,
      }),
    ).toBeInTheDocument()
  })

  it('allows a learner to select a domain', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'My subjects' }))
    const topic = screen.getByRole('button', {
      name: /linux fundamentals/i,
    })

    await user.click(topic)

    expect(topic).toHaveAttribute('aria-pressed', 'true')

    expect(
      screen.getByRole('region', {
        name: /selected learning domain/i,
      }),
    ).toBeInTheDocument()
  })

  it('allows the selected domain to be cleared', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'My subjects' }))
    await user.click(
      screen.getByRole('button', {
        name: /networking fundamentals/i,
      }),
    )

    await user.click(
      screen.getByRole('button', {
        name: /clear selection/i,
      }),
    )

    expect(
      screen.queryByRole('region', {
        name: /selected learning domain/i,
      }),
    ).not.toBeInTheDocument()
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
