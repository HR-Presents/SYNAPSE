import { SynapseLogo } from './components/ui/SynapseLogo'
import { useEffect, useRef, useState } from 'react'
import { KnowledgeCore } from './components/ui/KnowledgeCore'
import { LearningIllustration, WorkflowIllustration } from './components/ui/LearningIllustration'
import { DiagnosticWorkflow } from './features/diagnostics/DiagnosticWorkflow'
import type { Topic } from './types/api'
import './App.css'
import './styles/brand.css'

const topics: Topic[] = [
  {
    id: 'linux',
    title: 'Linux fundamentals',
    description: 'Explore operating systems, files, permissions and processes.',
  },
  {
    id: 'networking',
    title: 'Networking fundamentals',
    description: 'Understand connectivity, protocols and network communication.',
  },
]

const stages = [
  ['01', 'Diagnose', 'Discover gaps in your understanding.'],
  ['02', 'Connect', 'Explore relationships between concepts.'],
  ['03', 'Learn', 'Follow a personalized learning path.'],
  ['04', 'Master', 'Demonstrate genuine mastery.'],
]

function App() {
  const [selectedTopic, setSelectedTopic] = useState<Topic | null>(null)

  const [activeTopic, setActiveTopic] = useState<Topic | null>(null)

  const [motionEnabled, setMotionEnabled] = useState(
    () => !(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false),
  )

  const mainRef = useRef<HTMLElement>(null)
  const startButtonRef = useRef<HTMLButtonElement>(null)
  const hasOpenedAssessment = useRef(false)

  useEffect(() => {
    if (activeTopic) {
      hasOpenedAssessment.current = true
      mainRef.current?.focus()
    } else if (hasOpenedAssessment.current) {
      startButtonRef.current?.focus()
    }
  }, [activeTopic])

  return (
    <div className={`app-shell ${motionEnabled ? '' : 'motion-paused'}`}>
      <a className="skip-link" href="#main">
        Skip to content
      </a>

      <header className="app-header">
        {activeTopic ? (
          <span className="brand">
            <SynapseLogo />
          </span>
        ) : (
          <a className="brand" href="#main" aria-label="SYNAPSE home">
            <SynapseLogo />
          </a>
        )}

        {activeTopic ? (
          <span className="workspace-mode">Diagnostic workspace</span>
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
        {activeTopic ? (
          <DiagnosticWorkflow
            key={activeTopic.id}
            initialTopicId={activeTopic.id}
            onExit={() => setActiveTopic(null)}
          />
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
                  Development preview. Backend integration pending.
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

              <p className="development-note">Preview curriculum. Local development fixtures.</p>

              <div className="topic-grid">
                {topics.map((topic, index) => (
                  <button
                    key={topic.id}
                    type="button"
                    className="topic-card"
                    aria-pressed={selectedTopic?.id === topic.id}
                    onClick={() => setSelectedTopic(topic)}
                  >
                    <LearningIllustration topicId={topic.id} />
                    <span className="topic-number">DOMAIN 0{index + 1}</span>

                    <h3>{topic.title}</h3>

                    <p>{topic.description}</p>

                    <span className="topic-action">
                      {selectedTopic?.id === topic.id ? 'Selected' : 'Select domain'}
                    </span>
                  </button>
                ))}
              </div>

              {selectedTopic && (
                <section
                  className="selection-panel"
                  aria-label="Selected learning domain"
                  aria-live="polite"
                >
                  <div>
                    <p className="eyebrow">SELECTED DOMAIN</p>

                    <h3>{selectedTopic.title}</h3>

                    <p>Begin a diagnostic assessment to collect evidence of your understanding.</p>
                  </div>

                  <div className="selection-actions">
                    <button
                      className="secondary-button"
                      type="button"
                      onClick={() => setSelectedTopic(null)}
                    >
                      Clear selection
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

      <footer className="app-footer">
        <span>SYNAPSE / HR-Presents</span>
        <span>ConstructEd 2026</span>
        <span>Development preview v0.1.0</span>
      </footer>
    </div>
  )
}

export default App
