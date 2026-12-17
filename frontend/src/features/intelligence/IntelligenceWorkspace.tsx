import { AnswerReview } from './AnswerReview'
import { IntelligenceNavigation } from './IntelligenceNavigation'
import type { IntelligenceView } from './IntelligenceNavigation'

import { UnderstandingAnalytics } from './UnderstandingAnalytics'
import { useEffect, useState } from 'react'
import { ArrowLeft, BrainCircuit, AlertCircle, RefreshCw } from 'lucide-react'

import { KnowledgeGraph } from './KnowledgeGraph'
import { ConceptInspector } from './ConceptInspector'
import { intelligenceApi } from '../../services/api/intelligence'

import type { ValidatedKnowledgeGraph, MisconceptionReport } from '../../schemas/intelligence'

import { validateIntelligenceEvidence } from './validate-intelligence'
import './IntelligenceWorkspace.css'
import './intelligence-redesign.css'
import './intelligence-shell.css'

interface IntelligenceWorkspaceProps {
  sessionId: string
  topicId: string
  topicTitle: string
  onExit: () => void
  motionEnabled?: boolean
}

type WorkspaceState =
  | { status: 'loading' }
  | {
      status: 'ready'
      graph: ValidatedKnowledgeGraph
      report: MisconceptionReport
    }
  | {
      status: 'error'
      message: string
    }

function SessionIntelligenceWorkspace({
  sessionId,
  topicId,
  topicTitle,
  onExit,
  motionEnabled = true,
}: IntelligenceWorkspaceProps) {
  const [state, setState] = useState<WorkspaceState>({
    status: 'loading',
  })

  const [attempt, setAttempt] = useState(0)
  const [view, setView] = useState<IntelligenceView>('overview')

  const [selectedId, setSelectedId] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()

    async function loadIntelligence() {
      try {
        const [graph, report] = await Promise.all([
          intelligenceApi.getKnowledgeGraph(sessionId, controller.signal),
          intelligenceApi.getMisconceptions(sessionId, controller.signal),
        ])

        validateIntelligenceEvidence(graph, report, sessionId, topicId)

        if (controller.signal.aborted) return

        setSelectedId(null)

        setState({
          status: 'ready',
          graph,
          report,
        })
      } catch {
        if (controller.signal.aborted) return

        setState({
          status: 'error',
          message:
            'Your diagnostic intelligence could not be retrieved or verified. Your existing assessment has not been reset.',
        })
      }
    }

    void loadIntelligence()

    return () => controller.abort()
  }, [sessionId, topicId, attempt])

  function retry() {
    setState({ status: 'loading' })
    setAttempt((previous) => previous + 1)
  }

  return (
    <section className="intelligence-workspace" aria-label="Knowledge intelligence workspace">
      <header className="intelligence-workspace-header">
        <button type="button" className="intelligence-back" onClick={onExit}>
          <ArrowLeft size={17} aria-hidden="true" />
          Back to assessment results
        </button>

        <div className="intelligence-heading">
          <p className="intelligence-eyebrow">
            <BrainCircuit size={16} aria-hidden="true" />
            SYNAPSE LEARNING INTELLIGENCE
          </p>

          <h1>{topicTitle}</h1>

          <p>
            Understand what you know, discover what needs reinforcement, and explore the
            relationships behind your learning.
          </p>
        </div>
      </header>

      {state.status === 'loading' && (
        <div className="intelligence-state" role="status" aria-live="polite">
          <div className="intelligence-spinner" aria-hidden="true" />

          <h2>Preparing your knowledge map.</h2>

          <p>Retrieving and validating your diagnostic evidence.</p>
        </div>
      )}

      {state.status === 'error' && (
        <div className="intelligence-state">
          <AlertCircle size={36} aria-hidden="true" />

          <div role="alert">
            <h2>Intelligence temporarily unavailable.</h2>
            <p>{state.message}</p>
          </div>

          <button type="button" className="intelligence-retry" onClick={retry}>
            <RefreshCw size={16} aria-hidden="true" />
            Retry loading intelligence
          </button>
        </div>
      )}

      {state.status === 'ready' && (
        <>
          <div className="intelligence-overview" aria-label="Knowledge overview">
            <div>
              <span>Mapped concepts</span>
              <strong>{state.graph.nodes.length}</strong>
            </div>

            <div>
              <span>Knowledge gaps</span>
              <strong>{state.graph.nodes.filter((node) => node.status === 'gap').length}</strong>
            </div>

            <div>
              <span>Misconception findings</span>
              <strong>{state.report.findings.length}</strong>
            </div>

            <div>
              <span>Verified mastery</span>
              <strong>
                {state.graph.nodes.filter((node) => node.status === 'mastered').length}
              </strong>
            </div>
          </div>

          <div className="intelligence-shell">
            <IntelligenceNavigation value={view} onChange={setView} />

            <div className="intelligence-view">
              {view === 'overview' && (
                <>
                  <UnderstandingAnalytics
                    graph={state.graph}
                    report={state.report}
                    selectedId={selectedId}
                    onSelect={(id) => {
                      setSelectedId(id)
                      setView('graph')
                    }}
                  />

                  <button
                    type="button"
                    className="intelligence-next"
                    onClick={() => setView('answers')}
                  >
                    Review my answers
                  </button>
                </>
              )}

              {view === 'answers' && (
                <>
                  <AnswerReview report={state.report} />

                  <button
                    type="button"
                    className="intelligence-next"
                    onClick={() => setView('graph')}
                  >
                    Explore my knowledge gaps
                  </button>
                </>
              )}

              {view === 'graph' && (
                <div className="intelligence-graph-view">
                  <KnowledgeGraph
                    graph={state.graph}
                    selectedId={selectedId}
                    onSelect={setSelectedId}
                    motionEnabled={motionEnabled}
                  />

                  <ConceptInspector
                    graph={state.graph}
                    report={state.report}
                    selectedId={selectedId}
                    onSelect={setSelectedId}
                  />
                </div>
              )}
            </div>
          </div>

          <p className="intelligence-disclaimer">
            Based on your backend-verified assessment. Diagnostic scores indicate current
            understanding; verified mastery requires separate assessment evidence.
          </p>
        </>
      )}
    </section>
  )
}

export function IntelligenceWorkspace(props: IntelligenceWorkspaceProps) {
  return (
    <SessionIntelligenceWorkspace
      key={JSON.stringify([props.sessionId, props.topicId])}
      {...props}
    />
  )
}
