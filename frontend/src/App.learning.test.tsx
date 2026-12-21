import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import App from './App'
import { emptyStudyState, saveStudyState } from './features/learning-library/study-storage'

async function openLearning(domain: RegExp = /linux fundamentals/i) {
  const user = userEvent.setup()

  render(<App />)
  await user.click(screen.getByRole('button', { name: 'My subjects' }))

  await user.click(screen.getByRole('button', { name: domain }))

  await user.click(
    screen.getByRole('button', {
      name: 'Learn from scratch',
    }),
  )

  await screen.findByRole('region', { name: 'Learning workspace' }, { timeout: 5000 })

  return user
}

describe('Integrated learning workspace', () => {
  it('opens the Linux curriculum from the homepage', async () => {
    await openLearning()

    expect(
      screen.getByRole('region', {
        name: 'Learning workspace',
      }),
    ).toBeInTheDocument()

    expect(
      screen.getByRole('heading', {
        name: 'Operating System Basics',
      }),
    ).toBeInTheDocument()
  })

  it('opens the networking curriculum', async () => {
    await openLearning(/networking fundamentals/i)

    expect(
      screen.getByRole('heading', {
        name: 'Networking fundamentals',
        level: 1,
      }),
    ).toBeInTheDocument()

    expect(
      screen
        .getByRole('navigation', {
          name: 'Course lessons',
        })
        .querySelectorAll('button'),
    ).toHaveLength(8)
  })

  it('navigates between curriculum concepts', async () => {
    const user = await openLearning()

    await user.click(
      screen.getByRole('button', {
        name: 'Next concept',
      }),
    )

    expect(
      screen.getByRole('heading', {
        name: 'Filesystem',
      }),
    ).toBeInTheDocument()
  })

  it('transitions from lessons into the diagnostic assessment', async () => {
    const user = await openLearning()

    await user.click(
      screen.getByRole('button', {
        name: 'Check my understanding',
      }),
    )

    expect(
      await screen.findByRole('region', { name: 'Live diagnostic workspace' }, { timeout: 5000 }),
    ).toBeInTheDocument()

    expect(screen.getByRole('button', { name: /begin live assessment/i })).toBeInTheDocument()
  })

  it('returns home and restores the learning button focus', async () => {
    const user = await openLearning()

    await user.click(
      screen.getByRole('button', {
        name: 'Return to workspace',
      }),
    )

    expect(
      screen.getByRole('heading', {
        name: /my subjects/i,
      }),
    ).toBeInTheDocument()

    expect(
      screen.getByRole('button', {
        name: 'Learn from scratch',
      }),
    ).toHaveFocus()
  })
  it('finds notebook entries saved under the canonical Linux subject', async () => {
    expect(
      saveStudyState('linux-fundamentals', {
        ...emptyStudyState(),
        notes: { 'linux.os': 'My saved Linux note' },
      }),
    ).toBe(true)
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'My notebook' }))
    expect(screen.getByText('My saved Linux note')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Open lesson' }))
    expect(
      await screen.findByRole('heading', { name: 'Operating System Basics' }),
    ).toBeInTheDocument()
  })
})
