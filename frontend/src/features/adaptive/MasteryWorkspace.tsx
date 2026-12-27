import { useEffect, useRef, useState } from 'react'
import { learningEngineApi } from '../../services/api/learning-engine'

type Assessment = Awaited<ReturnType<typeof learningEngineApi.startMastery>>
type Result = Awaited<ReturnType<typeof learningEngineApi.submitMastery>>
type Answers = Record<string, number>

interface Props {
  sessionId: string
  conceptId: string
  title: string
  retention?: boolean
  onClose: () => void
}

function draftKey(assessment: Assessment) {
  return [
    'synapse',
    'mastery',
    'v1',
    assessment.session_id,
    assessment.attempt_id,
    assessment.bank_version,
  ].join(':')
}

function readDraft(assessment: Assessment): Answers {
  const answers: Answers = {}

  try {
    const raw = localStorage.getItem(draftKey(assessment))
    if (!raw) return answers

    const saved = JSON.parse(raw) as Record<string, unknown>

    for (const question of assessment.questions) {
      const value = saved[question.id]

      if (
        typeof value === 'number' &&
        Number.isInteger(value) &&
        value >= 0 &&
        value < question.options.length
      ) {
        answers[question.id] = value
      }
    }
  } catch {
    // Invalid drafts never become verified learner progress.
  }

  return answers
}

function errorMessage(reason: unknown) {
  return reason instanceof Error ? reason.message : 'Unable to complete the assessment request.'
}

export function MasteryWorkspace({
  sessionId,
  conceptId,
  title,
  retention = false,
  onClose,
}: Props) {
  const [assessment, setAssessment] = useState<Assessment | null>(null)
  const [result, setResult] = useState<Result | null>(null)
  const [answers, setAnswers] = useState<Answers>({})
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState('')
  const [storageWarning, setStorageWarning] = useState('')
  const [revision, setRevision] = useState(0)
  const [retryRequested, setRetryRequested] = useState(false)
  const request = useRef<AbortController | null>(null)
  const submitting = useRef(false)

  useEffect(() => {
    const controller = new AbortController()
    request.current = controller

    async function load() {
      try {
        const progress = await learningEngineApi.getProgress(sessionId, controller.signal)

        const active = progress.attempts.find(
          (item) => item.concept_id === conceptId && item.status === 'active',
        )

        const previous = [...progress.attempts]
          .reverse()
          .find((item) => item.concept_id === conceptId && item.status !== 'active')

        if (!active && previous && !retryRequested && !retention) {
          const recovered = await learningEngineApi.getMasteryResult(
            sessionId,
            previous.attempt_id,
            controller.signal,
          )

          if (controller.signal.aborted) return

          if (recovered.concept_id !== conceptId) {
            throw new Error('Assessment concept mismatch.')
          }

          setResult(recovered)
          return
        }

        const opened = retention
          ? await learningEngineApi.startRetention(sessionId, conceptId, controller.signal)
          : await learningEngineApi.startMastery(sessionId, conceptId, controller.signal)

        if (controller.signal.aborted) return

        if (active && active.attempt_id !== opened.attempt_id) {
          throw new Error('Active assessment recovery mismatch.')
        }

        setAssessment(opened)
        setAnswers(readDraft(opened))
        setResult(null)
      } catch (reason: unknown) {
        if (!controller.signal.aborted) {
          setError(errorMessage(reason))
        }
      } finally {
        if (!controller.signal.aborted) {
          setBusy(false)
        }
      }
    }

    void load()

    return () => {
      controller.abort()
      request.current?.abort()
    }
  }, [sessionId, conceptId, revision, retryRequested, retention])

  function selectAnswer(questionId: string, index: number) {
    if (!assessment || busy || submitting.current) return

    const updated = { ...answers, [questionId]: index }

    setAnswers(updated)

    try {
      localStorage.setItem(draftKey(assessment), JSON.stringify(updated))
      setStorageWarning('')
    } catch {
      setStorageWarning(
        'Browser storage is unavailable. Keep this page open to preserve your answers.',
      )
    }
  }

  function reload(retry = false) {
    setBusy(true)
    setError('')
    setResult(null)
    setAssessment(null)
    setRetryRequested(retry)
    setRevision((value) => value + 1)
  }

  async function submit() {
    if (!assessment || submitting.current || busy) return

    const payload = assessment.questions.map((question) => ({
      question_id: question.id,
      selected_index: answers[question.id],
    }))

    if (payload.some((answer) => !Number.isInteger(answer.selected_index))) {
      setError('Answer every question before submitting.')
      return
    }

    submitting.current = true
    setBusy(true)
    setError('')

    const controller = new AbortController()
    request.current = controller

    try {
      let verified: Result

      try {
        verified = await learningEngineApi.submitMastery(
          {
            session_id: sessionId,
            attempt_id: assessment.attempt_id,
            answers: payload,
          },
          controller.signal,
        )
      } catch (reason: unknown) {
        if (controller.signal.aborted) return

        // The submission may have succeeded before the
        // connection was interrupted. Recover its result.
        try {
          verified = await learningEngineApi.getMasteryResult(
            sessionId,
            assessment.attempt_id,
            controller.signal,
          )
        } catch {
          throw reason
        }
      }

      if (controller.signal.aborted) return

      if (verified.concept_id !== conceptId) {
        throw new Error('Assessment result concept mismatch.')
      }

      setResult(verified)

      try {
        localStorage.removeItem(draftKey(assessment))
      } catch {
        // Verified results remain authoritative on the backend.
      }
    } catch (reason: unknown) {
      if (!controller.signal.aborted) {
        setError(errorMessage(reason))
      }
    } finally {
      submitting.current = false

      if (!controller.signal.aborted) {
        setBusy(false)
      }
    }
  }

  const answered = assessment
    ? assessment.questions.filter((question) => Number.isInteger(answers[question.id])).length
    : 0

  return (
    <section className="student-card mastery-workspace">
      <div className="student-section-title">
        <div>
          <span className="student-kicker">
            {retention ? 'Retention verification' : 'Independent verification'}
          </span>
          <h2>{title}</h2>
        </div>

        <button className="secondary-button" disabled={busy} onClick={onClose}>
          {retention ? 'Back to revision queue' : 'Back to roadmap'}
        </button>
      </div>

      {busy && (
        <p role="status" aria-live="polite">
          {assessment ? 'Verifying your answers...' : 'Recovering your assessment...'}
        </p>
      )}

      {error && (
        <div className="student-alert" role="alert">
          <strong>Assessment request unsuccessful</strong>
          <p>{error}</p>

          {!assessment && (
            <button className="secondary-button" onClick={() => reload()}>
              Recover assessment
            </button>
          )}
        </div>
      )}

      {storageWarning && <p role="alert">{storageWarning}</p>}

      {result ? (
        <div className="mastery-result">
          <span className="student-kicker">Backend-verified result</span>

          <h2>
            {retention
              ? result.passed
                ? 'Retention verified'
                : 'Recall needs reinforcement'
              : result.mastery_verified
                ? 'Concept mastered'
                : 'Further review recommended'}
          </h2>

          {retention && (
            <p>
              Your historical mastery is preserved. Future revision dates reflect this assessment.
            </p>
          )}

          <strong className="mastery-score">{Math.round(result.score * 100)}%</strong>

          <p>
            {result.correct} of {result.total_questions} correct. Required score:{' '}
            {Math.round(result.passing_score * 100)}%.
          </p>

          <progress value={result.score} max={1} aria-label="Assessment score" />

          {result.feedback.map((feedback, index) => (
            <article
              key={feedback.question_id}
              className="mastery-feedback"
              data-correct={feedback.correct}
            >
              <h3>
                Question {index + 1}: {feedback.correct ? 'Correct' : 'Incorrect'}
              </h3>

              <p>Your answer: {feedback.selected_answer}</p>
              <p>Correct answer: {feedback.correct_answer}</p>
              <p>{feedback.explanation}</p>
            </article>
          ))}

          <div className="student-actions">
            <button className="primary-button" onClick={onClose}>
              {retention ? 'Return to revision queue' : 'Return to learning roadmap'}
            </button>

            {!result.passed && (
              <button className="secondary-button" onClick={() => reload(true)}>
                Retry assessment
              </button>
            )}
          </div>
        </div>
      ) : assessment ? (
        <>
          <p>
            Answer all questions independently.{' '}
            {retention ? 'Retention verification requires' : 'Mastery requires'}{' '}
            {Math.round(assessment.passing_score * 100)}%.
          </p>

          <p aria-live="polite">
            {answered} of {assessment.total_questions} answered
          </p>

          <progress
            value={answered}
            max={assessment.total_questions}
            aria-label="Assessment completion"
          />

          {assessment.questions.map((question, index) => (
            <fieldset key={question.id} className="mastery-question" disabled={busy}>
              <legend>
                {index + 1}. {question.prompt}
              </legend>

              {question.options.map((option, optionIndex) => (
                <label
                  key={optionIndex}
                  className="mastery-option"
                  data-selected={answers[question.id] === optionIndex}
                >
                  <input
                    type="radio"
                    name={`${assessment.attempt_id}:${question.id}`}
                    checked={answers[question.id] === optionIndex}
                    onChange={() => selectAnswer(question.id, optionIndex)}
                  />

                  <span>{option}</span>
                </label>
              ))}
            </fieldset>
          ))}

          <div className="student-actions">
            <button
              className="primary-button"
              disabled={busy || answered !== assessment.total_questions}
              onClick={() => void submit()}
            >
              {retention ? 'Submit retention assessment' : 'Submit for mastery verification'}
            </button>

            <button className="secondary-button" disabled={busy} onClick={onClose}>
              Save and return
            </button>
          </div>

          {!storageWarning && (
            <small>
              Answer drafts are saved in this browser. Verified results are stored by the backend.
            </small>
          )}
        </>
      ) : null}
    </section>
  )
}
