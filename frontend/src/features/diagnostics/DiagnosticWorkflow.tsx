import { useState } from 'react'
import { DiagnosticAssessment } from './DiagnosticAssessment'
import { diagnosticFixtures } from './fixtures'
import type { DiagnosticAnswer } from './types'
import './workflow.css'

const topics = [
  {
    id: 'linux',
    title: 'Linux fundamentals',
    description: 'Explore filesystems, permissions and process management.',
    category: 'OPERATING SYSTEMS',
  },
  {
    id: 'networking',
    title: 'Networking fundamentals',
    description: 'Explore addressing, DNS and transport protocols.',
    category: 'COMPUTER NETWORKS',
  },
]

type WorkflowState =
  | { stage: 'selection' }
  | { stage: 'assessment'; topicId: string }
  | {
      stage: 'completed'
      topicId: string
      answers: DiagnosticAnswer[]
    }

interface DiagnosticWorkflowProps {
  onExit: () => void
  initialTopicId?: string
}

export function DiagnosticWorkflow({ onExit, initialTopicId }: DiagnosticWorkflowProps) {
  const [state, setState] = useState<WorkflowState>(() =>
    initialTopicId && topics.some((topic) => topic.id === initialTopicId)
      ? { stage: 'assessment', topicId: initialTopicId }
      : { stage: 'selection' },
  )

  if (state.stage === 'selection') {
    return (
      <section className="diagnostic-shell workflow-shell" aria-label="Learning domain selection">
        <header className="diagnostic-header">
          <div>
            <p className="eyebrow">ADAPTIVE DIAGNOSTICS</p>
            <h2>Discover what you understand.</h2>
            <p className="workflow-description">
              Choose a learning domain to begin your diagnostic assessment.
            </p>
          </div>

          <button className="secondary-button" onClick={onExit}>
            Return to workspace
          </button>
        </header>

        <div className="workflow-notice">
          Development preview. Questions are local fixtures and responses are not graded.
        </div>

        <div className="workflow-topic-grid">
          {topics.map((topic) => (
            <article key={topic.id} className="workflow-topic-card">
              <p className="eyebrow">{topic.category}</p>

              <h3>{topic.title}</h3>

              <p>{topic.description}</p>

              <div className="workflow-topic-meta">
                {diagnosticFixtures[topic.id]?.length ?? 0}
                {' questions'}
              </div>

              <button
                className="diagnostic-primary"
                onClick={() =>
                  setState({
                    stage: 'assessment',
                    topicId: topic.id,
                  })
                }
              >
                Start {topic.title}
              </button>
            </article>
          ))}
        </div>
      </section>
    )
  }

  const topic = topics.find((item) => item.id === state.topicId)

  if (!topic) {
    return (
      <section className="diagnostic-shell">
        <h2>Learning domain unavailable</h2>

        <button className="secondary-button" onClick={() => setState({ stage: 'selection' })}>
          Choose another domain
        </button>
      </section>
    )
  }

  if (state.stage === 'assessment') {
    return (
      <DiagnosticAssessment
        key={topic.id}
        topicTitle={topic.title}
        questions={diagnosticFixtures[topic.id] ?? []}
        onExit={() => setState({ stage: 'selection' })}
        onComplete={(answers) =>
          setState({
            stage: 'completed',
            topicId: topic.id,
            answers,
          })
        }
      />
    )
  }

  const questions = diagnosticFixtures[topic.id] ?? []

  return (
    <section className="diagnostic-shell workflow-shell" aria-label="Assessment completion">
      <div className="workflow-completion-symbol" aria-hidden="true">
        <svg viewBox="0 0 48 48" fill="none" width="48" height="48">
          <circle cx="24" cy="24" r="20" stroke="currentColor" strokeWidth="1.5" />
          <path
            d="M15 24l6 6 12-13"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      <p className="eyebrow">RESPONSE COLLECTION COMPLETE</p>

      <h2>Assessment completed.</h2>

      <p className="workflow-description">
        Your responses for {topic.title} have been collected in this preview session.
      </p>

      <div className="workflow-metrics">
        <article>
          <span>Responses collected</span>
          <strong>{state.answers.length}</strong>
        </article>

        <article>
          <span>Total questions</span>
          <strong>{questions.length}</strong>
        </article>

        <article>
          <span>Grading status</span>
          <strong>Pending</strong>
        </article>
      </div>

      <div className="workflow-notice" role="status">
        Backend verification is not connected. No mastery score, misconception diagnosis or
        personalized learning path has been generated.
      </div>

      <div className="workflow-response-summary">
        <h3>Your collected responses</h3>

        {state.answers.map((answer, index) => {
          const question = questions.find((item) => item.id === answer.questionId)

          return (
            <article className="diagnostic-review-item" key={answer.questionId}>
              <h4>
                {index + 1}. {question?.prompt}
              </h4>

              <p>Selected answer: {question?.options[answer.selectedOption]}</p>

              <p>Confidence: {answer.confidence}</p>
            </article>
          )
        })}
      </div>

      <div className="diagnostic-actions">
        <button className="secondary-button" onClick={onExit}>
          Return to workspace
        </button>

        <button className="diagnostic-primary" onClick={() => setState({ stage: 'selection' })}>
          Start another assessment
        </button>
      </div>
    </section>
  )
}
