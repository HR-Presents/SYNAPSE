import { lazy, Suspense, useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { IntelligenceErrorBoundary } from './IntelligenceErrorBoundary'

function BrokenGraph(): never {
  throw new Error('Internal graph rendering failure')
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('Isolated intelligence recovery', () => {
  it('renders healthy intelligence normally', () => {
    render(
      <IntelligenceErrorBoundary onReturn={vi.fn()}>
        <p>Knowledge graph available</p>
      </IntelligenceErrorBoundary>,
    )

    expect(screen.getByText('Knowledge graph available')).toBeInTheDocument()
  })

  it('isolates graph rendering failures', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})

    render(
      <>
        <h1>SYNAPSE</h1>

        <IntelligenceErrorBoundary onReturn={vi.fn()}>
          <BrokenGraph />
        </IntelligenceErrorBoundary>
      </>,
    )

    expect(screen.getByRole('heading', { name: 'SYNAPSE' })).toBeInTheDocument()

    expect(screen.getByRole('alert')).toHaveTextContent('Unable to display your knowledge map')
  })

  it('does not expose internal exception details', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})

    render(
      <IntelligenceErrorBoundary onReturn={vi.fn()}>
        <BrokenGraph />
      </IntelligenceErrorBoundary>,
    )

    expect(screen.queryByText('Internal graph rendering failure')).not.toBeInTheDocument()
  })

  it('provides a return action after failure', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})

    const user = userEvent.setup()
    const onReturn = vi.fn()

    render(
      <IntelligenceErrorBoundary onReturn={onReturn}>
        <BrokenGraph />
      </IntelligenceErrorBoundary>,
    )

    await user.click(
      screen.getByRole('button', {
        name: 'Back to assessment results',
      }),
    )

    expect(onReturn).toHaveBeenCalledOnce()
  })

  it('focuses the recovery heading', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})

    render(
      <IntelligenceErrorBoundary onReturn={vi.fn()}>
        <BrokenGraph />
      </IntelligenceErrorBoundary>,
    )

    expect(
      screen.getByRole('heading', {
        name: 'Unable to display your knowledge map',
      }),
    ).toHaveFocus()
  })

  it('isolates rejected lazy-loaded modules', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})

    const BrokenModule = lazy(async () => {
      throw new Error('Module unavailable')
    })

    render(
      <IntelligenceErrorBoundary onReturn={vi.fn()}>
        <Suspense fallback={<p>Loading intelligence</p>}>
          <BrokenModule />
        </Suspense>
      </IntelligenceErrorBoundary>,
    )

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Unable to display your knowledge map',
    )
  })

  it('preserves parent assessment state after graph failure', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})

    const user = userEvent.setup()

    function AssessmentHarness() {
      const [score] = useState(75)
      const [showGraph, setShowGraph] = useState(false)

      if (showGraph) {
        return (
          <IntelligenceErrorBoundary onReturn={() => setShowGraph(false)}>
            <BrokenGraph />
          </IntelligenceErrorBoundary>
        )
      }

      return (
        <>
          <h2>Completed assessment: {score}%</h2>

          <button type="button" onClick={() => setShowGraph(true)}>
            Explore my knowledge map
          </button>
        </>
      )
    }

    render(<AssessmentHarness />)

    await user.click(
      screen.getByRole('button', {
        name: 'Explore my knowledge map',
      }),
    )

    expect(screen.getByRole('alert')).toBeInTheDocument()

    await user.click(
      screen.getByRole('button', {
        name: 'Back to assessment results',
      }),
    )

    expect(
      screen.getByRole('heading', {
        name: 'Completed assessment: 75%',
      }),
    ).toBeInTheDocument()
  })
})
