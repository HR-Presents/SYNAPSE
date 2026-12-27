import { useEffect, useRef, useState } from 'react'
import { Brain, BookOpen, Sparkles } from 'lucide-react'
import { learningEngineApi } from '../../services/api/learning-engine'

import { loadTutorExplanation, saveTutorExplanation } from './tutor-storage'

type Explanation = Awaited<ReturnType<typeof learningEngineApi.explain>>

interface Props {
  sessionId: string
  conceptId: string
  onClose: () => void
  onLesson: () => void
}

export function PersonalizedTutor({ sessionId, conceptId, onClose, onLesson }: Props) {
  const [response, setResponse] = useState<Explanation | null>(() =>
    loadTutorExplanation(sessionId, conceptId),
  )
  const [restored, setRestored] = useState(
    () => loadTutorExplanation(sessionId, conceptId) !== null,
  )
  const [storageWarning, setStorageWarning] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [hintVisible, setHintVisible] = useState(false)
  const request = useRef<AbortController | null>(null)

  useEffect(() => {
    return () => request.current?.abort()
  }, [])

  async function explain(useAI: boolean) {
    request.current?.abort()

    const controller = new AbortController()
    request.current = controller

    setBusy(true)
    setError('')
    setHintVisible(false)

    try {
      const result = await learningEngineApi.explain(
        {
          session_id: sessionId,
          concept_id: conceptId,
          use_ai: useAI,
        },
        controller.signal,
      )

      if (!controller.signal.aborted) {
        setResponse(result)
        setRestored(false)
        setStorageWarning(!saveTutorExplanation(sessionId, conceptId, result))
      }
    } catch (reason: unknown) {
      if (!controller.signal.aborted) {
        setError(reason instanceof Error ? reason.message : 'Unable to retrieve your explanation.')
      }
    } finally {
      if (!controller.signal.aborted) {
        setBusy(false)
      }
    }
  }

  return (
    <section className="student-card adaptive-tutor">
      <div className="student-section-title">
        <div>
          <span className="student-kicker">Intelligence engine</span>
          <h2>
            <Brain size={22} /> Personalized tutor
          </h2>
        </div>

        <button className="secondary-button" onClick={onClose}>
          Back to roadmap
        </button>
      </div>

      <p>
        Explore this concept using explanations informed by your diagnostic performance and learning
        needs.
      </p>

      <div className="student-actions">
        <button className="primary-button" disabled={busy} onClick={() => void explain(true)}>
          <Sparkles size={17} /> Personalized explanation
        </button>

        <button className="secondary-button" disabled={busy} onClick={() => void explain(false)}>
          <BookOpen size={17} /> Curated explanation
        </button>

        {busy && (
          <button
            className="secondary-button"
            onClick={() => {
              request.current?.abort()
              setBusy(false)
            }}
          >
            Cancel
          </button>
        )}
      </div>

      {busy && (
        <p role="status" aria-live="polite">
          Preparing your explanation. Local AI generation may take a moment.
        </p>
      )}

      {error && (
        <div className="student-alert" role="alert">
          <strong>Explanation unavailable</strong>
          <p>{error}</p>
          <p>Try again or choose a curated explanation.</p>
        </div>
      )}

      {restored && response && (
        <p role="status">
          Your previously saved explanation has been restored. You can generate a new explanation
          whenever needed.
        </p>
      )}

      {storageWarning && (
        <p className="student-alert" role="alert">
          This explanation is available now, but browser storage could not save it for your next
          visit.
        </p>
      )}

      {response && (
        <div className="adaptive-tutor-content">
          <div className="adaptive-tutor-source">
            <strong>
              {response.source === 'local_ai'
                ? 'Local AI explanation'
                : 'Curated curriculum explanation'}
            </strong>

            {response.generation && (
              <small>
                {response.generation.provider} / {response.generation.model}
                {' - '}
                {(response.generation.latency_ms / 1000).toFixed(1)}s
              </small>
            )}

            {response.fallback_reason && response.fallback_reason !== 'ai_disabled' && (
              <p>
                Personalized generation was unavailable. A curated explanation has been provided
                instead.
              </p>
            )}
          </div>

          <h2>{response.title}</h2>
          <p>{response.introduction}</p>

          {response.corrections.length > 0 && (
            <article>
              <h3>Correcting misunderstandings</h3>
              <ul>
                {response.corrections.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ul>
            </article>
          )}

          <article>
            <h3>Understanding the concept</h3>
            <p>{response.content.explanation}</p>
          </article>

          <article>
            <h3>Key points</h3>
            <ul>
              {response.content.key_points.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          </article>

          <article>
            <h3>Worked example</h3>
            <p>{response.content.example}</p>
          </article>

          <article>
            <h3>Try it yourself</h3>
            <p>{response.content.practice_question}</p>

            <button
              className="secondary-button"
              aria-expanded={hintVisible}
              onClick={() => setHintVisible((value) => !value)}
            >
              {hintVisible ? 'Hide hint' : 'Show hint'}
            </button>

            {hintVisible && <p>{response.content.hint}</p>}
          </article>

          {response.prerequisite_reviews.length > 0 && (
            <article>
              <h3>Foundations to review</h3>
              <ul>
                {response.prerequisite_reviews.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ul>
            </article>
          )}

          <p className="student-alert">
            Reading an explanation does not verify mastery. Independent assessment is required.
          </p>

          <button className="primary-button" onClick={onLesson}>
            Open full lesson
          </button>
        </div>
      )}
    </section>
  )
}
