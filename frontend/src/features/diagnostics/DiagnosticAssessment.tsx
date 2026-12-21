import { useEffect, useState } from 'react'
import { saveAssessmentDraft } from './assessment-storage'
import type { Confidence, DiagnosticAnswer, DiagnosticAssessmentProps } from './types'
import './diagnostics.css'
import './assessment-product.css'

const confidenceOptions: {
  value: Confidence
  label: string
  description: string
}[] = [
  {
    value: 'low',
    label: 'Unsure',
    description: 'I am mostly guessing.',
  },
  {
    value: 'medium',
    label: 'Somewhat sure',
    description: 'I understand part of this.',
  },
  {
    value: 'high',
    label: 'Confident',
    description: 'I can explain my reasoning.',
  },
]

export function DiagnosticAssessment({
  mode = 'preview',
  savedDraft,
  topicTitle,
  questions,
  onComplete,
  onExit,
  onSaveStatus,
}: DiagnosticAssessmentProps) {
  const [index, setIndex] = useState(savedDraft?.index ?? 0)
  const [answers, setAnswers] = useState<Record<string, Partial<DiagnosticAnswer>>>(
    savedDraft?.answers ?? {},
  )
  const [reviewing, setReviewing] = useState(savedDraft?.reviewing ?? false)
  const [storageAvailable, setStorageAvailable] = useState<boolean | null>(null)

  useEffect(() => {
    if (mode !== 'live' || !savedDraft) return

    const entries = Object.entries(answers).map(([id, answer]) => [
      id,
      {
        ...answer,
        questionId: id,
      },
    ])

    const saved = saveAssessmentDraft({
      ...savedDraft,
      phase: 'answering',
      index,
      reviewing,
      answers: Object.fromEntries(entries),
    })

    let active = true

    queueMicrotask(() => {
      if (active) {
        setStorageAvailable(saved)
        onSaveStatus?.(saved)
      }
    })

    return () => {
      active = false
    }
  }, [mode, savedDraft, answers, index, reviewing, onSaveStatus])
  const [confirmExit, setConfirmExit] = useState(false)

  const question = questions[index]

  const completedCount = questions.filter((item) => {
    const answer = answers[item.id]
    return answer?.selectedOption !== undefined && answer.confidence !== undefined
  }).length

  const progress = questions.length ? Math.round((completedCount / questions.length) * 100) : 0

  if (!question) {
    return (
      <section className="diagnostic-shell">
        <h2>No questions available</h2>
        <p>This assessment does not contain any questions.</p>
        <button className="secondary-button" onClick={onExit}>
          Return to workspace
        </button>
      </section>
    )
  }

  const current = answers[question.id] ?? {}

  const canContinue = current.selectedOption !== undefined && current.confidence !== undefined

  function updateAnswer(update: Partial<DiagnosticAnswer>) {
    if (!question) return

    setAnswers((previous) => ({
      ...previous,
      [question.id]: {
        ...previous[question.id],
        questionId: question.id,
        ...update,
      },
    }))
  }

  function completeAssessment() {
    const result: DiagnosticAnswer[] = []

    for (const item of questions) {
      const answer = answers[item.id]

      if (answer?.selectedOption === undefined || answer.confidence === undefined) {
        return
      }

      result.push({
        questionId: item.id,
        selectedOption: answer.selectedOption,
        confidence: answer.confidence,
      })
    }

    onComplete(result)
  }

  return (
    <section className="diagnostic-shell assessment-product" aria-label="Diagnostic assessment">
      <header className="diagnostic-header">
        <div>
          <p className="eyebrow">KNOWLEDGE DIAGNOSTICS</p>
          <h2>{topicTitle}</h2>
          <p className="development-note">
            {mode === 'live'
              ? 'Your responses will be evaluated by SYNAPSE.'
              : 'Practice mode - responses are not graded.'}
          </p>
        </div>

        <button className="secondary-button" onClick={() => setConfirmExit(true)}>
          Exit assessment
        </button>
      </header>

      {confirmExit && (
        <section className="diagnostic-notice" aria-label="Confirm exit">
          <p>
            {savedDraft
              ? storageAvailable
                ? 'Your progress is saved. You can continue this assessment later.'
                : 'Automatic saving is unavailable. Leaving may lose recent responses.'
              : "Leaving will discard this assessment's responses."}
          </p>
          <div className="diagnostic-actions">
            <button className="secondary-button" onClick={() => setConfirmExit(false)}>
              Continue assessment
            </button>
            <button className="diagnostic-primary" onClick={onExit}>
              {savedDraft && storageAvailable ? 'Save and exit' : 'Discard and exit'}
            </button>
          </div>
        </section>
      )}

      {savedDraft && (
        <p className="development-note" role="status">
          {storageAvailable === null
            ? 'Preparing automatic saving...'
            : storageAvailable
              ? 'Your assessment progress is saved on this device.'
              : 'Automatic saving is unavailable. Keep this assessment open.'}
        </p>
      )}

      <div className="diagnostic-progress">
        <div className="diagnostic-progress-label">
          <span>Assessment progress</span>
          <span>
            {completedCount} / {questions.length} answered
          </span>
        </div>

        <progress value={progress} max={100} aria-label="Assessment completion" />

        <span className="development-note">{progress}% complete</span>
      </div>

      <div className="assessment-product-layout">
        <aside className="assessment-navigator" aria-label="Question navigator">
          <h3>Questions</h3>
          <p>
            {completedCount} of {questions.length} answered
          </p>

          <div className="assessment-question-grid">
            {questions.map((item, position) => {
              const answer = answers[item.id]
              const answered =
                answer?.selectedOption !== undefined && answer.confidence !== undefined
              const selected = !reviewing && position === index

              return (
                <button
                  key={item.id}
                  type="button"
                  aria-label={`Go to question ${position + 1}, ${answered ? 'answered' : 'not answered'}`}
                  aria-current={selected ? 'step' : undefined}
                  data-answered={answered}
                  onClick={() => {
                    setIndex(position)
                    setReviewing(false)
                  }}
                >
                  {position + 1}
                </button>
              )
            })}
          </div>

          <div className="assessment-navigator-legend">
            <span>
              <i data-state="answered" /> Answered
            </span>
            <span>
              <i data-state="current" /> Current question
            </span>
            <span>
              <i data-state="pending" /> Not answered
            </span>
          </div>

          <button
            type="button"
            className="secondary-button assessment-review-entry"
            disabled={completedCount !== questions.length}
            onClick={() => setReviewing(true)}
          >
            Review all answers
          </button>
        </aside>

        {reviewing ? (
          <div className="diagnostic-question">
            <p className="eyebrow">RESPONSE REVIEW</p>
            <h3>Review your responses</h3>

            {questions.map((item, position) => {
              const answer = answers[item.id]

              return (
                <article key={item.id} className="diagnostic-review-item">
                  <h4>
                    {position + 1}. {item.prompt}
                  </h4>
                  <p>
                    {answer?.selectedOption !== undefined
                      ? item.options[answer.selectedOption]
                      : 'Not answered'}
                  </p>
                  <p>Confidence: {answer?.confidence ?? 'Not selected'}</p>

                  <button
                    className="secondary-button"
                    onClick={() => {
                      setIndex(position)
                      setReviewing(false)
                    }}
                  >
                    Edit question {position + 1}
                  </button>
                </article>
              )
            })}

            <div className="diagnostic-actions">
              <button className="secondary-button" onClick={() => setReviewing(false)}>
                Back to questions
              </button>

              <button
                className="diagnostic-primary"
                disabled={completedCount !== questions.length}
                onClick={completeAssessment}
              >
                Finish assessment
              </button>
            </div>
          </div>
        ) : (
          <div className="diagnostic-question">
            <p className="eyebrow">
              QUESTION {index + 1} OF {questions.length}
            </p>

            <fieldset>
              <legend>{question.prompt}</legend>

              <div className="diagnostic-options">
                {question.options.map((option, optionIndex) => (
                  <label className="diagnostic-option" key={optionIndex}>
                    <input
                      type="radio"
                      name={`answer-${question.id}`}
                      checked={current.selectedOption === optionIndex}
                      onChange={() => updateAnswer({ selectedOption: optionIndex })}
                    />
                    <span>{option}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset className="confidence-section">
              <legend>How confident are you?</legend>

              <div className="confidence-grid">
                {confidenceOptions.map((option) => (
                  <label className="confidence-option" key={option.value}>
                    <input
                      type="radio"
                      name={`confidence-${question.id}`}
                      checked={current.confidence === option.value}
                      onChange={() => updateAnswer({ confidence: option.value })}
                    />
                    <span>
                      <strong>{option.label}</strong>
                      <small>{option.description}</small>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="diagnostic-actions">
              <button
                className="secondary-button"
                disabled={index === 0}
                onClick={() => setIndex((value) => value - 1)}
              >
                Previous question
              </button>

              <button
                className="diagnostic-primary"
                disabled={!canContinue}
                onClick={() => {
                  if (index === questions.length - 1) {
                    const missing = questions.findIndex((item) => {
                      const answer = answers[item.id]
                      return answer?.selectedOption === undefined || answer.confidence === undefined
                    })

                    if (missing >= 0) {
                      setIndex(missing)
                    } else {
                      setReviewing(true)
                    }
                  } else {
                    setIndex((value) => value + 1)
                  }
                }}
              >
                {index === questions.length - 1 ? 'Review responses' : 'Next question'}
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
