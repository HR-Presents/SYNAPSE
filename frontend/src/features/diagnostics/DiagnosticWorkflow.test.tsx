import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { DiagnosticWorkflow } from './DiagnosticWorkflow'

function setup() {
  const user = userEvent.setup()
  const onExit = vi.fn()

  render(<DiagnosticWorkflow onExit={onExit} />)

  return { user, onExit }
}

async function finishLinuxAssessment(user: ReturnType<typeof userEvent.setup>) {
  await user.click(
    screen.getByRole('button', {
      name: 'Start Linux fundamentals',
    }),
  )

  for (let index = 0; index < 3; index++) {
    await user.click(screen.getAllByRole('radio')[0]!)

    await user.click(
      screen.getByRole('radio', {
        name: /^confident/i,
      }),
    )

    await user.click(
      screen.getByRole('button', {
        name: index === 2 ? 'Review responses' : 'Next question',
      }),
    )
  }

  await user.click(
    screen.getByRole('button', {
      name: 'Finish assessment',
    }),
  )
}

describe('Diagnostic workflow', () => {
  it('presents available learning domains', () => {
    setup()

    expect(
      screen.getByRole('heading', {
        name: 'Linux fundamentals',
      }),
    ).toBeInTheDocument()

    expect(
      screen.getByRole('heading', {
        name: 'Networking fundamentals',
      }),
    ).toBeInTheDocument()
  })

  it('starts the selected assessment', async () => {
    const { user } = setup()

    await user.click(
      screen.getByRole('button', {
        name: 'Start Networking fundamentals',
      }),
    )

    expect(screen.getByText('What is the primary purpose of an IP address?')).toBeInTheDocument()
  })

  it('returns to the workspace', async () => {
    const { user, onExit } = setup()

    await user.click(
      screen.getByRole('button', {
        name: 'Return to workspace',
      }),
    )

    expect(onExit).toHaveBeenCalledTimes(1)
  })

  it('returns to topic selection after confirmed exit', async () => {
    const { user } = setup()

    await user.click(
      screen.getByRole('button', {
        name: 'Start Linux fundamentals',
      }),
    )

    await user.click(
      screen.getByRole('button', {
        name: 'Exit assessment',
      }),
    )

    await user.click(
      screen.getByRole('button', {
        name: 'Discard and exit',
      }),
    )

    expect(
      screen.getByRole('button', {
        name: 'Start Linux fundamentals',
      }),
    ).toBeInTheDocument()
  })

  it('completes an assessment without fabricating grades', async () => {
    const { user } = setup()

    await finishLinuxAssessment(user)

    expect(
      screen.getByRole('heading', {
        name: 'Assessment completed.',
      }),
    ).toBeInTheDocument()

    expect(screen.getByText('Pending')).toBeInTheDocument()

    expect(screen.getByRole('status')).toHaveTextContent('Backend verification is not connected.')
  })

  it('allows a new assessment after completion', async () => {
    const { user } = setup()

    await finishLinuxAssessment(user)

    await user.click(
      screen.getByRole('button', {
        name: 'Start another assessment',
      }),
    )

    expect(
      screen.getByRole('button', {
        name: 'Start Networking fundamentals',
      }),
    ).toBeInTheDocument()
  })
})
