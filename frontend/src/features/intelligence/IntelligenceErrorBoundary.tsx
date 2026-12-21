import { Component, createRef } from 'react'
import type { ErrorInfo, ReactNode } from 'react'
import { AlertCircle, ArrowLeft } from 'lucide-react'

interface Props {
  children: ReactNode
  onReturn: () => void
}

interface State {
  failed: boolean
}

export class IntelligenceErrorBoundary extends Component<Props, State> {
  state: State = { failed: false }

  private readonly headingRef = createRef<HTMLHeadingElement>()

  static getDerivedStateFromError(): State {
    return { failed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (import.meta.env.DEV) {
      console.error('SYNAPSE intelligence rendering failed', error, info.componentStack)
    }

    this.headingRef.current?.focus()
  }

  render() {
    if (!this.state.failed) {
      return this.props.children
    }

    return (
      <section className="workspace-recovery" aria-label="Intelligence recovery">
        <div className="workspace-recovery-content" role="alert">
          <span className="workspace-recovery-icon" aria-hidden="true">
            <AlertCircle size={30} strokeWidth={1.5} />
          </span>

          <p className="eyebrow">SYNAPSE INTELLIGENCE RECOVERY</p>

          <h2 ref={this.headingRef} tabIndex={-1}>
            Unable to display your knowledge map
          </h2>

          <p>An unexpected rendering error interrupted the intelligence workspace.</p>

          <p className="workspace-recovery-note">
            Your completed assessment results are still available. You do not need to repeat the
            assessment.
          </p>
        </div>

        <div className="workspace-recovery-actions">
          <button className="primary-button" type="button" onClick={this.props.onReturn}>
            <ArrowLeft size={17} aria-hidden="true" />
            Back to assessment results
          </button>
        </div>
      </section>
    )
  }
}
