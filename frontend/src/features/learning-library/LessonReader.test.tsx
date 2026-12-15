import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { LessonReader } from './LessonReader'

function setup() {
  const onExit = vi.fn()
  const onAssessment = vi.fn()

  render(<LessonReader topicId="linux-fundamentals" onExit={onExit} onAssessment={onAssessment} />)

  return {
    user: userEvent.setup(),
    onExit,
    onAssessment,
  }
}

describe('Interactive lesson reader', () => {
  it('renders the first curriculum concept', () => {
    setup()

    expect(
      screen.getByRole('heading', {
        name: 'Operating System Basics',
      }),
    ).toBeInTheDocument()
  })

  it('renders all eight course navigation items', () => {
    setup()

    expect(
      screen
        .getByRole('navigation', {
          name: 'Course lessons',
        })
        .querySelectorAll('button'),
    ).toHaveLength(8)
  })

  it('navigates to the next concept', async () => {
    const { user } = setup()

    await user.click(screen.getByRole('button', { name: 'Next concept' }))

    expect(screen.getByRole('heading', { name: 'Shell Basics' })).toBeInTheDocument()
  })

  it('reveals a lesson hint on request', async () => {
    const { user } = setup()

    await user.click(screen.getByRole('button', { name: 'Reveal a hint' }))

    expect(screen.getByRole('button', { name: 'Hide hint' })).toHaveAttribute(
      'aria-expanded',
      'true',
    )
  })

  it('records lesson completion without awarding mastery', async () => {
    const { user } = setup()

    await user.click(
      screen.getByRole('button', {
        name: 'Mark as completed',
      }),
    )

    expect(screen.getByText('1 of 8 lessons completed')).toBeInTheDocument()

    expect(
      screen.getByRole('button', {
        name: 'Lesson completed',
      }),
    ).toBeDisabled()
  })

  it('preserves notes when changing lessons', async () => {
    const { user } = setup()

    await user.type(
      screen.getByLabelText('Personal notes for this concept'),
      'The kernel manages system resources.',
    )

    await user.click(screen.getByRole('button', { name: 'Next concept' }))

    await user.click(screen.getByRole('button', { name: 'Previous' }))

    expect(screen.getByLabelText('Personal notes for this concept')).toHaveValue(
      'The kernel manages system resources.',
    )
  })

  it('starts the assessment when requested', async () => {
    const { user, onAssessment } = setup()

    await user.click(
      screen.getByRole('button', {
        name: 'Check my understanding',
      }),
    )

    expect(onAssessment).toHaveBeenCalledOnce()
  })

  it('returns to the learning workspace', async () => {
    const { user, onExit } = setup()

    await user.click(
      screen.getByRole('button', {
        name: 'Return to workspace',
      }),
    )

    expect(onExit).toHaveBeenCalledOnce()
  })
})
