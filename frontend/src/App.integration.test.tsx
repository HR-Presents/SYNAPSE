import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import App from './App'

async function startAssessment(domain: RegExp = /linux fundamentals/i) {
  const user = userEvent.setup()

  render(<App />)

  await user.click(screen.getByRole('button', { name: domain }))

  await user.click(
    screen.getByRole('button', {
      name: /start assessment/i,
    }),
  )

  return user
}

describe('SYNAPSE application integration', () => {
  it('starts the Linux assessment directly', async () => {
    await startAssessment()

    expect(
      screen.getByRole('region', {
        name: 'Diagnostic assessment',
      }),
    ).toBeInTheDocument()

    expect(screen.getByText('What is the purpose of the Linux root directory?')).toBeInTheDocument()
  })

  it('starts the networking assessment directly', async () => {
    await startAssessment(/networking fundamentals/i)

    expect(screen.getByText('What is the primary purpose of an IP address?')).toBeInTheDocument()
  })

  it('moves keyboard focus to the assessment workspace', async () => {
    await startAssessment()

    expect(screen.getByRole('main')).toHaveFocus()
  })

  it('protects assessment responses from accidental exit', async () => {
    const user = await startAssessment()

    await user.click(screen.getAllByRole('radio')[0]!)

    await user.click(
      screen.getByRole('button', {
        name: 'Exit assessment',
      }),
    )

    await user.click(
      screen.getByRole('button', {
        name: 'Continue assessment',
      }),
    )

    expect(screen.getAllByRole('radio')[0]).toBeChecked()
  })

  it('completes the workflow and restores workspace focus', async () => {
    const user = await startAssessment()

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

    expect(
      screen.getByRole('heading', {
        name: 'Assessment completed.',
      }),
    ).toBeInTheDocument()

    expect(screen.getByRole('status')).toHaveTextContent('Backend verification is not connected.')

    await user.click(
      screen.getByRole('button', {
        name: 'Return to workspace',
      }),
    )

    expect(
      screen.getByRole('heading', {
        name: /knowledge,\s*connected/i,
      }),
    ).toBeInTheDocument()

    expect(
      screen.getByRole('button', {
        name: /start assessment/i,
      }),
    ).toHaveFocus()
  })
})
