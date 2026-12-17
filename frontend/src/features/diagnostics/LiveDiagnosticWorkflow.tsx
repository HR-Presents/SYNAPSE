import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { learningApi } from '../../services/api/learning'
import { IntelligenceErrorBoundary } from '../intelligence/IntelligenceErrorBoundary'
import { getLesson, resolveCurriculumTopic } from '../learning-library/curriculum'
import { DiagnosticAssessment } from './DiagnosticAssessment'
import type { DiagnosticAnswer } from './types'
import type {
  DiagnosticAssessment as Assessment,
  DiagnosticResult,
} from '../../schemas/diagnostics'
import './live-diagnostics.css'

const LazyIntelligenceWorkspace = lazy(() =>
  import('../intelligence/IntelligenceWorkspace').then((module) => ({
    default: module.IntelligenceWorkspace,
  })),
)

interface Props {
  topicId: string
  topicTitle: string
  onExit: () => void
  motionEnabled?: boolean
}

type State =
  | { stage: 'ready' }
  | { stage: 'loading' }
  | { stage: 'assessment'; data: Assessment }
  | { stage: 'submitting'; answered: number; total: number }
  | { stage: 'results'; data: DiagnosticResult }
  | { stage: 'error'; message: string }

const confidenceValues = {
  low: 0.25,
  medium: 0.6,
  high: 0.9,
} as const

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'An unexpected connection error occurred.'
}

export function LiveDiagnosticWorkflow({
  topicId,
  topicTitle,
  onExit,
  motionEnabled = true,
}: Props) {
  const [state, setState] = useState<State>({
    stage: 'ready',
  })

  const [showIntelligence, setShowIntelligence] = useState(false)

  const intelligenceEntryRef = useRef<HTMLButtonElement>(null)
  const intelligenceContainerRef = useRef<HTMLDivElement>(null)
  const restoreIntelligenceFocus = useRef(false)

  useEffect(() => {
    if (showIntelligence) {
      intelligenceContainerRef.current?.focus()
    } else if (restoreIntelligenceFocus.current) {
      intelligenceEntryRef.current?.focus()
      restoreIntelligenceFocus.current = false
    }
  }, [showIntelligence])

  const requestRef = useRef<AbortController | null>(null)

  useEffect(() => {
    return () => requestRef.current?.abort()
  }, [])

  async function start() {
    if (requestRef.current) return

    const canonicalId = resolveCurriculumTopic(topicId)

    if (!canonicalId) {
      setState({
        stage: 'error',
        message: 'This subject is not available for assessment.',
      })
      return
    }

    const controller = new AbortController()
    requestRef.current = controller

    setState({ stage: 'loading' })

    try {
      const session = await learningApi.createSession(canonicalId, controller.signal)

      if (session.topic_id !== canonicalId) {
        throw new Error('Backend returned an unexpected subject.')
      }

      const assessment = await learningApi.startDiagnostic(session.id, controller.signal)

      if (assessment.session_id !== session.id) {
        throw new Error('Assessment session verification failed.')
      }

      const questionIds = new Set(assessment.questions.map((question) => question.id))

      if (questionIds.size !== assessment.questions.length) {
        throw new Error('Duplicate diagnostic questions received.')
      }

      if (!controller.signal.aborted) {
        setState({
          stage: 'assessment',
          data: assessment,
        })
      }
    } catch (error) {
      if (!controller.signal.aborted) {
        setState({
          stage: 'error',
          message: errorMessage(error),
        })
      }
    } finally {
      if (requestRef.current === controller) {
        requestRef.current = null
      }
    }
  }

  async function submit(assessment: Assessment, answers: DiagnosticAnswer[]) {
    if (requestRef.current) return

    const controller = new AbortController()
    requestRef.current = controller

    const total = assessment.total_questions

    setState({
      stage: 'submitting',
      answered: 0,
      total,
    })

    try {
      const answerMap = new Map(answers.map((answer) => [answer.questionId, answer]))

      if (answers.length !== total || answerMap.size !== total) {
        throw new Error('Assessment responses are incomplete.')
      }

      for (const question of assessment.questions) {
        const answer = answerMap.get(question.id)

        if (
          !answer ||
          !Number.isInteger(answer.selectedOption) ||
          answer.selectedOption < 0 ||
          answer.selectedOption >= question.options.length
        ) {
          throw new Error('Invalid assessment response.')
        }
      }

      let answered = 0

      for (const question of assessment.questions) {
        const answer = answerMap.get(question.id)!

        const receipt = await learningApi.submitAnswer(
          {
            session_id: assessment.session_id,
            question_id: question.id,
            selected_index: answer.selectedOption,
            confidence: confidenceValues[answer.confidence],
          },
          controller.signal,
        )

        answered += 1

        if (
          !receipt.accepted ||
          receipt.session_id !== assessment.session_id ||
          receipt.question_id !== question.id ||
          receipt.answered !== answered ||
          receipt.total_questions !== total ||
          receipt.completed !== (answered === total)
        ) {
          throw new Error('Backend answer verification failed.')
        }

        if (controller.signal.aborted) return

        setState({
          stage: 'submitting',
          answered,
          total,
        })
      }

      const result = await learningApi.getResults(assessment.session_id, controller.signal)

      if (
        result.session_id !== assessment.session_id ||
        !result.completed ||
        result.answered !== total ||
        result.total_questions !== total
      ) {
        throw new Error('Diagnostic results are incomplete.')
      }

      if (!controller.signal.aborted) {
        setState({ stage: 'results', data: result })
      }
    } catch (error) {
      if (!controller.signal.aborted) {
        setState({
          stage: 'error',
          message: errorMessage(error),
        })
      }
    } finally {
      if (requestRef.current === controller) {
        requestRef.current = null
      }
    }
  }

  if (state.stage === 'results' && showIntelligence) {
    const canonicalTopic = resolveCurriculumTopic(topicId)

    function returnToResults() {
      restoreIntelligenceFocus.current = true
      setShowIntelligence(false)
    }

    if (canonicalTopic) {
      return (
        <div ref={intelligenceContainerRef} tabIndex={-1} className="live-intelligence-container">
          <IntelligenceErrorBoundary onReturn={returnToResults}>
            <Suspense
              fallback={
                <section
                  className="live-intelligence-loading"
                  aria-label="Loading knowledge intelligence"
                >
                  <div role="status">
                    <h2>Preparing your intelligence workspace.</h2>
                    <p>Your assessment results are preserved.</p>
                  </div>

                  <button type="button" className="live-secondary" onClick={returnToResults}>
                    Back to assessment results
                  </button>
                </section>
              }
            >
              <LazyIntelligenceWorkspace
                sessionId={state.data.session_id}
                topicId={canonicalTopic}
                topicTitle={topicTitle}
                motionEnabled={motionEnabled}
                onExit={returnToResults}
              />
            </Suspense>
          </IntelligenceErrorBoundary>
        </div>
      )
    }
  }

  if (state.stage === 'assessment') {
    return (
      <DiagnosticAssessment
        key={state.data.session_id}
        topicTitle={topicTitle}
        questions={state.data.questions}
        mode="live"
        onComplete={(answers) => {
          void submit(state.data, answers)
        }}
        onExit={onExit}
      />
    )
  }

  return (
    <section className="live-diagnostic" aria-label="Live diagnostic workspace">
      <button className="live-secondary" onClick={onExit} disabled={state.stage === 'submitting'}>
        Return to workspace
      </button>

      <p className="live-eyebrow">KNOWLEDGE INTELLIGENCE</p>

      <h1>{topicTitle}</h1>

      {state.stage === 'ready' && (
        <>
          <h2>Discover what you understand.</h2>
          <p>
            Complete a diagnostic assessment to identify your strengths and areas for improvement.
            Your responses are evaluated by SYNAPSE.
          </p>
          <button className="live-primary" onClick={() => void start()}>
            Begin live assessment
          </button>
        </>
      )}

      {state.stage === 'loading' && (
        <div role="status">Preparing your diagnostic assessment...</div>
      )}

      {state.stage === 'submitting' && (
        <div role="status">
          <h2>Verifying your understanding</h2>
          <progress
            value={state.answered}
            max={state.total}
            aria-label="Answer submission progress"
          />
          <p>
            {state.answered} of {state.total} responses verified
          </p>
        </div>
      )}

      {state.stage === 'error' && (
        <div role="alert" className="live-error">
          <h2>Assessment interrupted</h2>
          <p>{state.message}</p>
          <p>
            Some responses may already have been saved. Starting again creates a new assessment
            session.
          </p>
          <button className="live-primary" onClick={() => void start()}>
            Start new assessment
          </button>
        </div>
      )}

      {state.stage === 'results' && (
        <>
          <p className="live-verified">BACKEND-VERIFIED RESULTS</p>

          <h2>Your understanding, measured.</h2>

          <div className="live-intelligence-entry">
            <div>
              <p className="live-intelligence-label">YOUR KNOWLEDGE INTELLIGENCE</p>

              <strong>See how your understanding connects.</strong>

              <p>
                Explore concept relationships, identify weak foundations, and examine the evidence
                behind suspected misconceptions.
              </p>
            </div>

            <button
              ref={intelligenceEntryRef}
              type="button"
              className="live-intelligence-action"
              onClick={() => setShowIntelligence(true)}
            >
              Explore my knowledge map
            </button>
          </div>

          <div className="live-metrics">
            <article>
              <span>Diagnostic score</span>
              <strong>{Math.round(state.data.score * 100)}%</strong>
            </article>

            <article>
              <span>Correct responses</span>
              <strong>
                {state.data.correct}/{state.data.total_questions}
              </strong>
            </article>

            <article>
              <span>Concepts evaluated</span>
              <strong>{state.data.concepts.length}</strong>
            </article>
          </div>

          <h2>Concept-level understanding</h2>

          <div className="live-concepts">
            {state.data.concepts.map((concept) => (
              <article key={concept.concept_id}>
                <h3>{getLesson(concept.concept_id)?.title ?? concept.concept_id}</h3>

                <progress
                  value={concept.score}
                  max={1}
                  aria-label={`${concept.concept_id} diagnostic score`}
                />

                <p>
                  {concept.correct}/{concept.total} correct
                  {' · '}
                  {Math.round(concept.score * 100)}%
                </p>

                <p>Average confidence: {Math.round(concept.average_confidence * 100)}%</p>
              </article>
            ))}
          </div>

          <p>
            Diagnostic scores reflect assessment performance. Mastery requires further learning and
            verification.
          </p>
        </>
      )}
    </section>
  )
}
