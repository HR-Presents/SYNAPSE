import { SynapseLogo } from './components/ui/SynapseLogo'
import { WorkspaceErrorBoundary } from './components/ui/WorkspaceErrorBoundary'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { KnowledgeCore } from './components/ui/KnowledgeCore'
import { WorkflowIllustration } from './components/ui/LearningIllustration'
import { SubjectLibrary } from './features/topics/SubjectLibrary'
import { getStudySummary } from './features/learning-library/study-summary'

import {
  curriculum,
  resolveCurriculumTopic,
  getAvailableCurriculumTopics,
} from './features/learning-library/curriculum'
import type { Topic } from './types/api'
import './App.css'
import './styles/brand.css'

const LazyLessonReader = lazy(() =>
  import('./features/learning-library/LessonReader').then((module) => ({
    default: module.LessonReader,
  })),
)

const LazyLiveDiagnosticWorkflow = lazy(() =>
  import('./features/diagnostics/LiveDiagnosticWorkflow').then((module) => ({
    default: module.LiveDiagnosticWorkflow,
  })),
)

function WorkspaceLoading({
  mode,
  onExit,
}: {
  mode: 'learning' | 'assessment'
  onExit: () => void
}) {
  return (
    <section className="workspace-loading" aria-label="Loading workspace">
      <div role="status" aria-live="polite">
        <span className="workspace-loading-indicator" aria-hidden="true" />

        <p className="eyebrow">SYNAPSE LEARNING INTELLIGENCE</p>

        <h2>{mode === 'learning' ? 'Preparing your lessons' : 'Preparing your assessment'}</h2>

        <p>Loading your learning workspace.</p>
      </div>

      <button className="secondary-button" type="button" onClick={onExit}>
        Return to workspace
      </button>
    </section>
  )
}

const stages = [
  ['01', 'Diagnose', 'Discover gaps in your understanding.'],
  ['02', 'Connect', 'Explore relationships between concepts.'],
  ['03', 'Learn', 'Follow a personalized learning path.'],
  ['04', 'Master', 'Demonstrate genuine mastery.'],
]

function App() {
  const [selectedTopic, setSelectedTopic] = useState<Topic | null>(null)

  const [activeTopic, setActiveTopic] = useState<Topic | null>(null)
  const [learningTopic, setLearningTopic] = useState<Topic | null>(null)

  const workspaceActive = Boolean(activeTopic || learningTopic)
  const studySummary = selectedTopic ? getStudySummary(selectedTopic.id) : null

  const learningCurriculumId = learningTopic ? resolveCurriculumTopic(learningTopic.id) : undefined

  const [motionEnabled, setMotionEnabled] = useState(
    () => !(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false),
  )

  const mainRef = useRef<HTMLElement>(null)
  const selectionRef = useRef<HTMLElement>(null)
  const startButtonRef = useRef<HTMLButtonElement>(null)
  const learnButtonRef = useRef<HTMLButtonElement>(null)
  const previousWorkspace = useRef<'learning' | 'assessment' | null>(null)

  useEffect(() => {
    if (activeTopic) {
      previousWorkspace.current = 'assessment'
      mainRef.current?.focus()
    } else if (learningTopic) {
      previousWorkspace.current = 'learning'
    } else if (previousWorkspace.current) {
      if (previousWorkspace.current === 'learning') {
        learnButtonRef.current?.focus()
      } else {
        startButtonRef.current?.focus()
      }

      previousWorkspace.current = null
    }
  }, [activeTopic, learningTopic])

  useEffect(() => {
    if (selectedTopic && !workspaceActive) {
      selectionRef.current?.scrollIntoView?.({
        behavior: 'auto',
        block: 'nearest',
      })
    }
  }, [selectedTopic, workspaceActive])

  return (
    <div className={`app-shell ${motionEnabled ? '' : 'motion-paused'}`}>
      <a className="skip-link" href="#main">
        Skip to content
      </a>

      <header className="app-header">
        {workspaceActive ? (
          <span className="brand">
            <SynapseLogo />
          </span>
        ) : (
          <a className="brand" href="#main" aria-label="SYNAPSE home">
            <SynapseLogo />
          </a>
        )}

        {workspaceActive ? (
          <span className="workspace-mode">
            {learningTopic ? 'Learning workspace' : 'Diagnostic workspace'}
          </span>
        ) : (
          <nav aria-label="Main navigation">
            <a href="#domains">Learning domains</a>
            <a href="#workflow">How it works</a>
          </nav>
        )}

        <button
          className="motion-control"
          type="button"
          aria-pressed={motionEnabled}
          onClick={() => setMotionEnabled((enabled) => !enabled)}
        >
          Motion: {motionEnabled ? 'on' : 'off'}
        </button>
      </header>

      <main id="main" className="main-content" ref={mainRef} tabIndex={-1}>
        {learningTopic && learningCurriculumId ? (
          <WorkspaceErrorBoundary
            key={`learning:${learningTopic.id}`}
            mode="learning"
            onExit={() => setLearningTopic(null)}
          >
            <Suspense
              fallback={<WorkspaceLoading mode="learning" onExit={() => setLearningTopic(null)} />}
            >
              <LazyLessonReader
                key={learningTopic.id}
                topicId={learningCurriculumId}
                onExit={() => setLearningTopic(null)}
                onAssessment={() => {
                  setActiveTopic(learningTopic)
                  setLearningTopic(null)
                }}
              />
            </Suspense>
          </WorkspaceErrorBoundary>
        ) : activeTopic ? (
          <WorkspaceErrorBoundary
            key={`assessment:${activeTopic.id}`}
            mode="assessment"
            onExit={() => setActiveTopic(null)}
          >
            <Suspense
              fallback={<WorkspaceLoading mode="assessment" onExit={() => setActiveTopic(null)} />}
            >
              <LazyLiveDiagnosticWorkflow
                key={activeTopic.id}
                topicId={activeTopic.id}
                topicTitle={activeTopic.title}
                motionEnabled={motionEnabled}
                onExit={() => setActiveTopic(null)}
              />
            </Suspense>
          </WorkspaceErrorBoundary>
        ) : (
          <>
            <section className="hero" aria-labelledby="hero-title">
              <div className="hero-copy">
                <p className="eyebrow">A MORE MEANINGFUL WAY TO LEARN</p>

                <h1 id="hero-title">
                  Knowledge,
                  <span>connected.</span>
                </h1>

                <p className="hero-description">
                  Discover what you know, understand what you are missing, and develop genuine
                  mastery through adaptive learning.
                </p>

                <a className="primary-button" href="#domains">
                  Explore learning domains
                  <span aria-hidden="true"> &rarr;</span>
                </a>

                <p className="development-note">
                  Discover your strengths and build deeper understanding.
                </p>
              </div>

              <KnowledgeCore motionEnabled={motionEnabled} />
            </section>

            <section id="domains" className="section">
              <p className="eyebrow">LEARNING WORKSPACE</p>

              <h2>Your learning workspace</h2>

              <p className="section-description">
                Begin with a topic. SYNAPSE will adapt your learning experience to your
                understanding.
              </p>

              <p className="development-note">
                {curriculum.lessons.length} guided lessons across{' '}
                {getAvailableCurriculumTopics().length} available subjects. Diagnostic assessments
                are evaluated by the local backend.
              </p>

              {selectedTopic && (
                <section
                  className="selection-panel"
                  ref={selectionRef}
                  aria-label="Selected learning domain"
                  aria-live="polite"
                >
                  <div>
                    <p className="eyebrow">SELECTED DOMAIN</p>

                    <h3>{selectedTopic.title}</h3>

                    <p>
                      Choose guided lessons or check your existing understanding through an
                      assessment.
                    </p>
                  </div>

                  {studySummary?.started && (
                    <div className="returning-learner">
                      <p className="eyebrow">YOUR SAVED PROGRESS</p>

                      <div className="returning-learner-heading">
                        <strong>
                          {studySummary.finished
                            ? 'Course completed'
                            : 'Continue your learning journey'}
                        </strong>

                        <strong>{studySummary.percentage}%</strong>
                      </div>

                      <progress
                        value={studySummary.completed}
                        max={studySummary.total}
                        aria-label="Saved subject progress"
                      />

                      <p>
                        {studySummary.completed} of {studySummary.total} lessons completed
                      </p>

                      <p>Last opened: {studySummary.currentConcept}</p>

                      <small>
                        Study progress is saved on this device. Verified mastery is measured
                        separately.
                      </small>
                    </div>
                  )}

                  <div className="selection-actions">
                    <button
                      className="secondary-button"
                      type="button"
                      onClick={() => setSelectedTopic(null)}
                    >
                      Clear selection
                    </button>

                    <button
                      className="secondary-button learn-entry-button"
                      type="button"
                      ref={learnButtonRef}
                      disabled={!resolveCurriculumTopic(selectedTopic.id)}
                      onClick={() => {
                        if (resolveCurriculumTopic(selectedTopic.id)) {
                          setLearningTopic(selectedTopic)
                        }
                      }}
                    >
                      {studySummary?.finished
                        ? 'Review lessons'
                        : studySummary?.started
                          ? 'Resume learning'
                          : 'Learn from scratch'}
                    </button>

                    <button
                      className="primary-button"
                      type="button"
                      ref={startButtonRef}
                      onClick={() => setActiveTopic(selectedTopic)}
                    >
                      Start assessment
                      <span aria-hidden="true">&rarr;</span>
                    </button>
                  </div>
                </section>
              )}
              <SubjectLibrary
                selectedId={selectedTopic?.id}
                onSelect={(subject) =>
                  setSelectedTopic({
                    id: subject.id,
                    title: subject.title,
                    description: subject.description,
                  })
                }
              />
            </section>

            <section id="workflow" className="section">
              <p className="eyebrow">THE LEARNING LOOP</p>

              <h2>Small steps. Deeper understanding.</h2>

              <div className="workflow-grid">
                {stages.map(([number, title, description]) => (
                  <article className="workflow-card" key={number}>
                    <WorkflowIllustration stage={number} />
                    <h3>{title}</h3>
                    <p>{description}</p>
                  </article>
                ))}
              </div>
            </section>
          </>
        )}
      </main>

      <footer className="synapse-product-footer">
        <div className="spf-brand">
          <strong>synapse.</strong>
          <span>Beyond answers. Build understanding.</span>
        </div>

        <div className="spf-developer">
          <span>Developed by</span>
          <strong>HR-Presents</strong>
        </div>
      </footer>
    </div>
  )
}

export default App
