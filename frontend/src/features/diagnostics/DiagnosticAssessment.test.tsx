import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { DiagnosticAssessment } from './DiagnosticAssessment'
import { diagnosticFixtures } from './fixtures'

function setup() {
  const onComplete = vi.fn()
  const onExit = vi.fn()
  const user = userEvent.setup()

  render(
    <DiagnosticAssessment
      topicTitle="Linux fundamentals"
      questions={diagnosticFixtures.linux!}
      onComplete={onComplete}
      onExit={onExit}
    />,
  )

  return { user, onComplete, onExit }
}

describe('Diagnostic assessment', () => {
  it('renders the selected learning domain', () => {
    setup()

    expect(
      screen.getByRole('heading', {
        name: 'Linux fundamentals',
      }),
    ).toBeInTheDocument()
  })

  it('requires an answer and confidence before continuing', async () => {
    const { user } = setup()

    const next = screen.getByRole('button', {
      name: 'Next question',
    })

    expect(next).toBeDisabled()

    await user.click(screen.getAllByRole('radio')[0]!)
    expect(next).toBeDisabled()

    await user.click(screen.getByRole('radio', { name: /^confident/i }))

    expect(next).toBeEnabled()
  })

  it('tracks answered questions', async () => {
    const { user } = setup()

    await user.click(screen.getAllByRole('radio')[0]!)
    await user.click(screen.getByRole('radio', { name: /^confident/i }))

    expect(screen.getByText('1 / 3 answered')).toBeInTheDocument()
  })

  it('preserves answers when navigating backwards', async () => {
    const { user } = setup()

    await user.click(screen.getAllByRole('radio')[0]!)
    await user.click(screen.getByRole('radio', { name: /^confident/i }))

    await user.click(screen.getByRole('button', { name: 'Next question' }))

    await user.click(screen.getByRole('button', { name: 'Previous question' }))

    expect(screen.getAllByRole('radio')[0]).toBeChecked()
  })

  it('requires confirmation before discarding responses', async () => {
    const { user, onExit } = setup()

    await user.click(screen.getByRole('button', { name: 'Exit assessment' }))

    expect(onExit).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Discard and exit' }))

    expect(onExit).toHaveBeenCalledTimes(1)
  })

  it('collects responses without generating mastery scores', async () => {
    const { user, onComplete } = setup()

    for (let index = 0; index < 3; index++) {
      await user.click(screen.getAllByRole('radio')[0]!)

      await user.click(screen.getByRole('radio', { name: /^confident/i }))

      await user.click(
        screen.getByRole('button', {
          name: index === 2 ? 'Review responses' : 'Next question',
        }),
      )
    }

    await user.click(screen.getByRole('button', { name: 'Finish assessment' }))

    expect(onComplete).toHaveBeenCalledWith([
      {
        questionId: 'preview-linux-1',
        selectedOption: 0,
        confidence: 'high',
      },
      {
        questionId: 'preview-linux-2',
        selectedOption: 0,
        confidence: 'high',
      },
      {
        questionId: 'preview-linux-3',
        selectedOption: 0,
        confidence: 'high',
      },
    ])
  })

  it('supports an empty question collection', () => {
    render(
      <DiagnosticAssessment
        topicTitle="Empty assessment"
        questions={[]}
        onComplete={vi.fn()}
        onExit={vi.fn()}
      />,
    )

    expect(
      screen.getByRole('heading', {
        name: 'No questions available',
      }),
    ).toBeInTheDocument()
  })
})
