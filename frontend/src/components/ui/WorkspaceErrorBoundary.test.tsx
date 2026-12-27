import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { WorkspaceErrorBoundary } from './WorkspaceErrorBoundary'

function BrokenWorkspace(): never {
  throw new Error('Simulated workspace rendering failure')
}

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

describe('Workspace error recovery', () => {
  it('renders healthy workspace content normally', () => {
    render(
      <WorkspaceErrorBoundary mode="learning" onExit={vi.fn()}>
        <h2>Healthy learning content</h2>
      </WorkspaceErrorBoundary>,
    )

    expect(screen.getByRole('heading', { name: 'Healthy learning content' })).toBeInTheDocument()

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it.each(['learning', 'assessment'] as const)(
    'isolates rendering failures in the %s workspace',
    (mode) => {
      render(
        <>
          <header>Application shell</header>

          <WorkspaceErrorBoundary mode={mode} onExit={vi.fn()}>
            <BrokenWorkspace />
          </WorkspaceErrorBoundary>

          <footer>Application footer</footer>
        </>,
      )

      expect(screen.getByRole('banner')).toBeInTheDocument()
      expect(screen.getByRole('contentinfo')).toBeInTheDocument()

      expect(screen.getByRole('region', { name: 'Workspace recovery' })).toBeInTheDocument()

      expect(screen.getByRole('alert')).toBeInTheDocument()

      expect(
        screen.getByRole('heading', {
          name: `Unable to open your ${mode} workspace`,
        }),
      ).toBeInTheDocument()
    },
  )

  it('allows the learner to return to the main workspace', async () => {
    const user = userEvent.setup()
    const onExit = vi.fn()

    render(
      <WorkspaceErrorBoundary mode="learning" onExit={onExit}>
        <BrokenWorkspace />
      </WorkspaceErrorBoundary>,
    )

    await user.click(screen.getByRole('button', { name: 'Return to workspace' }))

    expect(onExit).toHaveBeenCalledTimes(1)
  })

  it('provides a reload recovery option', () => {
    render(
      <WorkspaceErrorBoundary mode="assessment" onExit={vi.fn()}>
        <BrokenWorkspace />
      </WorkspaceErrorBoundary>,
    )

    expect(screen.getByRole('button', { name: 'Reload SYNAPSE' })).toBeEnabled()
  })

  it('moves keyboard focus to the recovery heading', () => {
    const { rerender } = render(
      <WorkspaceErrorBoundary mode="learning" onExit={vi.fn()}>
        <p>Healthy content</p>
      </WorkspaceErrorBoundary>,
    )

    rerender(
      <WorkspaceErrorBoundary mode="learning" onExit={vi.fn()}>
        <BrokenWorkspace />
      </WorkspaceErrorBoundary>,
    )

    expect(
      screen.getByRole('heading', {
        name: 'Unable to open your learning workspace',
      }),
    ).toHaveFocus()
  })

  it('does not expose internal exception details', () => {
    render(
      <WorkspaceErrorBoundary mode="learning" onExit={vi.fn()}>
        <BrokenWorkspace />
      </WorkspaceErrorBoundary>,
    )

    expect(screen.queryByText('Simulated workspace rendering failure')).not.toBeInTheDocument()

    expect(screen.getByText(/Unsaved assessment responses may be lost/)).toBeInTheDocument()
  })

  it('resets recovery state when a different workspace opens', () => {
    const { rerender } = render(
      <WorkspaceErrorBoundary key="learning:linux" mode="learning" onExit={vi.fn()}>
        <BrokenWorkspace />
      </WorkspaceErrorBoundary>,
    )

    expect(screen.getByRole('alert')).toBeInTheDocument()

    rerender(
      <WorkspaceErrorBoundary key="assessment:linux" mode="assessment" onExit={vi.fn()}>
        <h2>Assessment ready</h2>
      </WorkspaceErrorBoundary>,
    )

    expect(screen.getByRole('heading', { name: 'Assessment ready' })).toBeInTheDocument()

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
