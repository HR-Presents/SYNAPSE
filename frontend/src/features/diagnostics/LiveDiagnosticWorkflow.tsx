import { ArrowRight, ClipboardCheck, ChartNoAxesCombined, ShieldCheck } from 'lucide-react'
import { useDiagnosticRequest } from './useDiagnosticRequest'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { learningApi } from '../../services/api/learning'
import { intelligenceApi } from '../../services/api/intelligence'
import { IntelligenceErrorBoundary } from '../intelligence/IntelligenceErrorBoundary'
import { getLesson, resolveCurriculumTopic } from '../learning-library/curriculum'
import { DiagnosticAssessment } from './DiagnosticAssessment'
import type { DiagnosticAnswer } from './types'
import {
  archiveAssessment,
  loadAssessmentHistory,
  summarizeAssessmentHistory,
} from './assessment-history'
import {
  loadAssessmentDraft,
  saveAssessmentDraft,
  type AssessmentDraft,
} from './assessment-storage'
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
  newAttempt?: boolean
  onBusyChange?: (busy: boolean) => void
  onSaveStatus?: (saved: boolean) => void
  onOpenIntelligence?: (sessionId: string) => void
}

type State =
  | { stage: 'ready' }
  | { stage: 'recovery'; draft: AssessmentDraft }
  | { stage: 'loading' }
  | { stage: 'assessment'; data: Assessment; draft: AssessmentDraft }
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
  newAttempt = false,
  onBusyChange,
  onSaveStatus,
  onOpenIntelligence,
}: Props) {
  const [state, setState] = useState<State>(() => {
    const canonicalId = resolveCurriculumTopic(topicId)

    if (canonicalId) {
      const saved = loadAssessmentDraft(canonicalId)

      if (saved.status === 'ready' && saved.draft.phase === 'answering') {
        return {
          stage: 'assessment',
          data: saved.draft.assessment,
          draft: saved.draft,
        }
      }

      if (saved.status === 'ready') {
        const history = loadAssessmentHistory(canonicalId)
        if (
          newAttempt &&
          saved.draft.phase === 'completed' &&
          history.status === 'ready' &&
          history.attempts.some(
            (item) => item.result.session_id === saved.draft.assessment.session_id,
          )
        ) {
          return { stage: 'ready' }
        }

        return {
          stage: 'recovery',
          draft: saved.draft,
        }
      }

      if (saved.status === 'invalid') {
        return {
          stage: 'error',
          message: 'Your saved assessment could not be validated.',
        }
      }
    }

    return { stage: 'ready' }
  })

  const { acquireRequest, releaseRequest, hasActiveRequest } = useDiagnosticRequest()

  const [showIntelligence, setShowIntelligence] = useState(false)
  const [historyRevision, setHistoryRevision] = useState(0)
  const [historyError, setHistoryError] = useState<string | null>(null)

  const historyTopic = resolveCurriculumTopic(topicId)
  const history = historyTopic ? loadAssessmentHistory(historyTopic) : null

  const attempts = history?.status === 'ready' ? history.attempts : []
  const historySummary = summarizeAssessmentHistory(attempts)

  function preserveResult(draft: AssessmentDraft, result: DiagnosticResult) {
    const completedDraft: AssessmentDraft = {
      ...draft,
      phase: 'completed',
    }

    const archived = archiveAssessment({
      version: 1,
      completedAt: new Date().toISOString(),
      draft: completedDraft,
      result,
    })

    const active = loadAssessmentDraft(draft.topicId)

    if (
      active.status === 'ready' &&
      active.draft.assessment.session_id === draft.assessment.session_id
    ) {
      saveAssessmentDraft(completedDraft)
    }

    if (!archived) {
      setHistoryError('Your result is available, but assessment history could not be saved safely.')
    } else {
      setHistoryError(null)
      setHistoryRevision((value) => value + 1)
    }

    return archived
  }

  async function sendRemaining(
    draft: AssessmentDraft,
    controller: AbortController,
    acceptedIds: ReadonlySet<string>,
  ) {
    const { assessment } = draft
    const total = assessment.total_questions
    let answered = acceptedIds.size

    setState({ stage: 'submitting', answered, total })

    for (const question of assessment.questions) {
      if (acceptedIds.has(question.id)) continue
      const answer = draft.answers[question.id]
      if (answer?.selectedOption === undefined || answer.confidence === undefined) {
        throw new Error('Saved assessment responses are incomplete.')
      }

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
      if (controller.signal.aborted) throw new Error('Assessment request cancelled.')
      setState({ stage: 'submitting', answered, total })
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
    return result
  }

  async function restoreResult(draft: AssessmentDraft) {
    const controller = acquireRequest()
    if (!controller) return

    onBusyChange?.(true)
    setState({ stage: 'loading' })

    try {
      let result = await learningApi.getResults(draft.assessment.session_id, controller.signal)

      if (controller.signal.aborted) return
      if (
        result.session_id !== draft.assessment.session_id ||
        result.total_questions !== draft.assessment.total_questions
      ) {
        throw new Error('Saved assessment results could not be verified.')
      }

      if (!result.completed) {
        if (draft.phase !== 'submitting' || result.answered >= result.total_questions) {
          throw new Error('The server has not confirmed a completed assessment.')
        }

        // Only resume answers that the server has not recorded. Verify any accepted
        // responses against the saved question, answer and confidence before continuing.
        const acceptedIds = new Set<string>()
        if (result.answered > 0) {
          const report = await intelligenceApi.getMisconceptions(
            draft.assessment.session_id,
            controller.signal,
          )
          if (
            report.topic_id !== draft.topicId ||
            report.session_id !== draft.assessment.session_id ||
            report.evidence.length !== result.answered ||
            report.evidence.filter((answer) => answer.correct).length !== result.correct
          ) {
            throw new Error('The server could not confirm the accepted responses.')
          }
          for (const evidence of report.evidence) {
            const question = draft.assessment.questions.find(
              (item) => item.id === evidence.question_id,
            )
            const answer = draft.answers[evidence.question_id]
            if (
              !question ||
              answer?.selectedOption === undefined ||
              answer.confidence === undefined ||
              question.concept_id !== evidence.concept_id ||
              question.options[answer.selectedOption] !== evidence.selected_answer ||
              Math.abs(confidenceValues[answer.confidence] - evidence.confidence) > 0.0001 ||
              acceptedIds.has(evidence.question_id)
            ) {
              throw new Error('Saved responses do not match the server evidence.')
            }
            acceptedIds.add(evidence.question_id)
          }
        }
        if (controller.signal.aborted) return
        result = await sendRemaining(draft, controller, acceptedIds)
      }

      if (
        result.answered !== draft.assessment.total_questions ||
        result.total_questions !== draft.assessment.total_questions ||
        !result.completed
      ) {
        throw new Error('Saved assessment results could not be verified.')
      }
      if (controller.signal.aborted) return
      preserveResult(draft, result)
      setState({ stage: 'results', data: result })
    } catch (error) {
      if (!controller.signal.aborted) {
        setHistoryError(`${errorMessage(error)} Your saved responses have been preserved.`)
        setState({ stage: 'recovery', draft })
      }
    } finally {
      releaseRequest(controller)
      if (!controller.signal.aborted) onBusyChange?.(false)
    }
  }

  function retakeAssessment() {
    if (hasActiveRequest() || !historyTopic) return

    const active = loadAssessmentDraft(historyTopic)
    const savedHistory = loadAssessmentHistory(historyTopic)

    if (savedHistory.status !== 'ready') {
      setHistoryError('Assessment history is unavailable. Previous work is protected.')
      return
    }

    if (active.status === 'ready') {
      const archived = savedHistory.attempts.some(
        (attempt) => attempt.result.session_id === active.draft.assessment.session_id,
      )

      if (active.draft.phase !== 'completed' || !archived) {
        setHistoryError('Recover your existing assessment before starting another.')
        return
      }
    } else if (active.status !== 'missing') {
      setHistoryError('Saved progress could not be accessed safely.')
      return
    }

    setHistoryError(null)
    setShowIntelligence(false)
    setState({ stage: 'ready' })
  }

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

  async function start() {
    if (hasActiveRequest()) return

    const canonicalId = resolveCurriculumTopic(topicId)

    if (!canonicalId) {
      setState({
        stage: 'error',
        message: 'This subject is not available for assessment.',
      })
      return
    }

    const existing = loadAssessmentDraft(canonicalId)

    const savedHistory = loadAssessmentHistory(canonicalId)
    const archivedExisting =
      existing.status === 'ready' &&
      existing.draft.phase === 'completed' &&
      savedHistory.status === 'ready' &&
      savedHistory.attempts.some(
        (item) => item.result.session_id === existing.draft.assessment.session_id,
      )

    if (existing.status !== 'missing' && !archivedExisting) {
      setState({
        stage: 'error',
        message: 'An existing assessment is preserved. Recover it before starting another.',
      })
      return
    }

    const controller = acquireRequest()
    if (!controller) return

    onBusyChange?.(true)
    setState({ stage: 'loading' })

    try {
      const session = await learningApi.createSession(canonicalId, controller.signal)

      if (session.topic_id !== canonicalId) {
        throw new Error('Backend returned an unexpected subject.')
      }

      if (
        savedHistory.status === 'ready' &&
        savedHistory.attempts.some((item) => item.result.session_id === session.id)
      ) {
        throw new Error('The backend did not create a fresh assessment session.')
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
        const draft: AssessmentDraft = {
          version: 1,
          topicId: canonicalId,
          assessment,
          phase: 'answering',
          index: 0,
          reviewing: false,
          answers: {},
        }

        if (!saveAssessmentDraft(draft)) {
          throw new Error(
            'Browser storage is unavailable. Your previous work has not been replaced.',
          )
        }

        setState({
          stage: 'assessment',
          data: assessment,
          draft,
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
      releaseRequest(controller)
      if (!controller.signal.aborted) onBusyChange?.(false)
    }
  }

  async function submit(
    assessment: Assessment,
    answers: DiagnosticAnswer[],
    draft: AssessmentDraft,
  ) {
    const controller = acquireRequest()
    if (!controller) return

    onBusyChange?.(true)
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

      const submissionDraft: AssessmentDraft = {
        ...draft,
        phase: 'submitting',
        reviewing: true,
        answers: Object.fromEntries(answers.map((answer) => [answer.questionId, answer])),
      }

      if (!saveAssessmentDraft(submissionDraft)) {
        throw new Error(
          'Your responses could not be saved safely. Free browser storage before submitting.',
        )
      }

      const result = await sendRemaining(submissionDraft, controller, new Set<string>())

      if (!controller.signal.aborted) {
        preserveResult(submissionDraft, result)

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
      releaseRequest(controller)
      if (!controller.signal.aborted) onBusyChange?.(false)
    }
  }

  function retryInterrupted() {
    const saved = historyTopic ? loadAssessmentDraft(historyTopic) : null
    if (saved?.status === 'ready') {
      if (saved.draft.phase === 'answering') {
        setState({ stage: 'assessment', data: saved.draft.assessment, draft: saved.draft })
      } else if (saved.draft.phase === 'completed' && newAttempt) {
        void start()
      } else {
        setState({ stage: 'recovery', draft: saved.draft })
      }
    } else {
      void start()
    }
  }

  if (state.stage === 'results' && showIntelligence) {
    const resultSessionId = state.data.session_id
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
                questions={
                  attempts.find((attempt) => attempt.result.session_id === resultSessionId)?.draft
                    .assessment.questions
                }
                onExit={returnToResults}
              />
            </Suspense>
          </IntelligenceErrorBoundary>
        </div>
      )
    }
  }

  const recoverySessionId = state.stage === 'recovery' ? state.draft.assessment.session_id : null

  if (state.stage === 'assessment') {
    return (
      <DiagnosticAssessment
        key={state.data.session_id}
        topicTitle={topicTitle}
        questions={state.data.questions}
        mode="live"
        savedDraft={state.draft}
        onSaveStatus={onSaveStatus}
        onComplete={(answers) => {
          void submit(state.data, answers, state.draft)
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

      <p className="live-eyebrow">Diagnostic assessment</p>

      <h1>{topicTitle}</h1>

      {state.stage === 'ready' && (
        <section className="diagnostic-welcome">
          <div className="diagnostic-welcome-copy">
            <h2>Discover what you understand.</h2>
            <p>
              Identify your strengths and areas for improvement with a backend-scored diagnostic.
            </p>
            <button className="live-primary" onClick={() => void start()}>
              Begin live assessment <ArrowRight size={17} aria-hidden="true" />
            </button>
          </div>
          <div className="diagnostic-welcome-steps">
            <h3>What to expect</h3>
            <div>
              <ClipboardCheck size={22} aria-hidden="true" />
              <span>
                <strong>Answer questions</strong>
                <small>Choose an answer and rate your confidence.</small>
              </span>
            </div>
            <div>
              <ShieldCheck size={22} aria-hidden="true" />
              <span>
                <strong>Study at your pace</strong>
                <small>Your responses are saved on this device as you work.</small>
              </span>
            </div>
            <div>
              <ChartNoAxesCombined size={22} aria-hidden="true" />
              <span>
                <strong>Understand your results</strong>
                <small>Review mistakes and follow a personalized learning plan.</small>
              </span>
            </div>
          </div>
        </section>
      )}

      {historyError && (
        <p role="alert" className="live-error">
          {historyError}
        </p>
      )}

      {state.stage === 'recovery' && (
        <section className="live-history">
          <h2>
            {state.draft.phase === 'completed' ? 'Your saved assessment' : 'Submission interrupted'}
          </h2>
          <p>
            {state.draft.phase === 'completed'
              ? 'View your previous results or begin a separate attempt. Your old score stays in history.'
              : 'Your responses are saved. Check whether the server completed your submission before retrying.'}
          </p>
          <button
            type="button"
            className="live-primary"
            onClick={() => void restoreResult(state.draft)}
          >
            Recover saved assessment
          </button>
          {state.draft.phase === 'completed' &&
            attempts.some((item) => item.result.session_id === recoverySessionId) && (
              <button type="button" className="live-secondary" onClick={retakeAssessment}>
                Retake assessment
              </button>
            )}
        </section>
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
          <p>Saved responses are protected from accidental replacement.</p>
          <button className="live-primary" onClick={retryInterrupted}>
            Retry assessment
          </button>
        </div>
      )}

      {(state.stage === 'ready' ||
        state.stage === 'recovery' ||
        (state.stage === 'results' && !onOpenIntelligence)) &&
        historySummary && (
          <section
            className="live-history"
            aria-label="Assessment history"
            data-revision={historyRevision}
          >
            <p className="live-eyebrow">YOUR LEARNING JOURNEY</p>
            <h2>Assessment progress</h2>
            <p>Compare your understanding across completed assessments.</p>

            {historySummary.attemptCount > 1 ? (
              <div className="history-metrics">
                <article>
                  <span>First score</span>
                  <strong>{Math.round(historySummary.firstScore * 100)}%</strong>
                </article>
                <article>
                  <span>Latest score</span>
                  <strong>{Math.round(historySummary.latestScore * 100)}%</strong>
                </article>
                <article>
                  <span>Best score</span>
                  <strong>{Math.round(historySummary.bestScore * 100)}%</strong>
                </article>
                <article>
                  <span>Score change</span>
                  <strong>
                    {historySummary.improvementPercentagePoints > 0 ? '+' : ''}
                    {Math.round(historySummary.improvementPercentagePoints)} pp
                  </strong>
                </article>
              </div>
            ) : (
              <p>
                Your baseline assessment is saved. Complete another assessment after practising to
                compare your progress.
              </p>
            )}

            <div className="history-attempts">
              {[...attempts].reverse().map((attempt, index) => (
                <article className="history-attempt" key={attempt.result.session_id}>
                  <div>
                    <strong>Attempt {attempts.length - index}</strong>
                    <p>{new Date(attempt.completedAt).toLocaleString()}</p>
                    <small>
                      {attempt.result.correct}/{attempt.result.total_questions} correct
                    </small>
                  </div>
                  <strong>{Math.round(attempt.result.score * 100)}%</strong>
                  <button
                    type="button"
                    className="live-secondary"
                    onClick={() => void restoreResult(attempt.draft)}
                  >
                    View results
                  </button>
                </article>
              ))}
            </div>

            <small>
              Saved assessment scores are diagnostic evidence, not verified mastery. Reopened
              results are checked against the backend.
            </small>
          </section>
        )}

      {state.stage === 'results' && (
        <>
          <p className="live-verified">BACKEND-VERIFIED RESULTS</p>

          <h2>Your understanding, measured.</h2>

          <button type="button" className="live-secondary" onClick={retakeAssessment}>
            Retake assessment
          </button>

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
              onClick={() => {
                if (
                  onOpenIntelligence &&
                  attempts.some((attempt) => attempt.result.session_id === state.data.session_id)
                )
                  onOpenIntelligence(state.data.session_id)
                else setShowIntelligence(true)
              }}
            >
              Explore my knowledge map
            </button>
          </div>

          <div className="live-metrics" role="region" aria-label="Diagnostic result summary">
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
                  {' / '}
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
