import { Component, createRef } from 'react'
import type { ErrorInfo, ReactNode } from 'react'
import { AlertCircle, ArrowLeft, RefreshCw } from 'lucide-react'

interface WorkspaceErrorBoundaryProps {
  mode: 'learning' | 'assessment'
  onExit: () => void
  children: ReactNode
}

interface WorkspaceErrorBoundaryState {
  failed: boolean
}

export class WorkspaceErrorBoundary extends Component<
  WorkspaceErrorBoundaryProps,
  WorkspaceErrorBoundaryState
> {
  state: WorkspaceErrorBoundaryState = {
    failed: false,
  }

  private readonly headingRef = createRef<HTMLHeadingElement>()

  static getDerivedStateFromError(): WorkspaceErrorBoundaryState {
    return { failed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (import.meta.env.DEV) {
      console.error('SYNAPSE workspace rendering failed', error, info.componentStack)
    }
  }

  componentDidUpdate(
    _previousProps: WorkspaceErrorBoundaryProps,
    previousState: WorkspaceErrorBoundaryState,
  ) {
    if (this.state.failed && !previousState.failed) {
      this.headingRef.current?.focus()
    }
  }

  render() {
    if (!this.state.failed) {
      return this.props.children
    }

    const workspace = this.props.mode === 'learning' ? 'learning workspace' : 'assessment workspace'

    return (
      <section className="workspace-recovery" aria-label="Workspace recovery">
        <div className="workspace-recovery-content" role="alert">
          <span className="workspace-recovery-icon" aria-hidden="true">
            <AlertCircle size={30} strokeWidth={1.5} />
          </span>

          <p className="eyebrow">SYNAPSE WORKSPACE RECOVERY</p>

          <h2 ref={this.headingRef} tabIndex={-1}>
            Unable to open your {workspace}
          </h2>

          <p>
            An unexpected application error interrupted this workspace. You can return to the
            learning domains or reload SYNAPSE.
          </p>

          <p className="workspace-recovery-note">
            Previously saved study progress may still be available. Unsaved assessment responses may
            be lost.
          </p>
        </div>

        <div className="workspace-recovery-actions">
          <button className="secondary-button" type="button" onClick={this.props.onExit}>
            <ArrowLeft size={17} aria-hidden="true" />
            Return to workspace
          </button>

          <button className="primary-button" type="button" onClick={() => window.location.reload()}>
            <RefreshCw size={17} aria-hidden="true" />
            Reload SYNAPSE
          </button>
        </div>
      </section>
    )
  }
}
