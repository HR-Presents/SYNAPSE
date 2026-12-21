import { MasteryWorkspace } from './MasteryWorkspace'
import { PersonalizedTutor } from './PersonalizedTutor'
import { useEffect, useState } from 'react'
import { ArrowRight, BookOpen, CheckCircle2, Clock, Lock, Target } from 'lucide-react'
import { learningEngineApi } from '../../services/api/learning-engine'
import { getLessons } from '../learning-library/curriculum'
import './AdaptiveLearningPlan.css'

type LearningPath = Awaited<ReturnType<typeof learningEngineApi.getLearningPath>>
type Progress = Awaited<ReturnType<typeof learningEngineApi.getProgress>>

interface Props {
  sessionId: string
  topicId: string
  onStudy: (conceptId: string) => void
  onAssessment: () => void
  onMistakes: () => void
}

const actionLabels = {
  relearn: 'Rebuild foundations',
  correct_misconception: 'Correct misconception',
  reinforce: 'Reinforce understanding',
  verify: 'Verify understanding',
} as const

type AdaptiveNavigation = {
  tutorConcept: string | null
  masteryConcept: string | null
}

function adaptiveNavigationKey(sessionId: string, topicId: string) {
  return `synapse:adaptive-navigation:v1:${topicId}:${sessionId}`
}

function loadAdaptiveNavigation(sessionId: string, topicId: string): AdaptiveNavigation {
  const empty = {
    tutorConcept: null,
    masteryConcept: null,
  }

  try {
    const raw = localStorage.getItem(adaptiveNavigationKey(sessionId, topicId))

    if (!raw) return empty

    const value = JSON.parse(raw)

    if (typeof value.masteryConcept === 'string') {
      return {
        tutorConcept: null,
        masteryConcept: value.masteryConcept,
      }
    }

    if (typeof value.tutorConcept === 'string') {
      return {
        tutorConcept: value.tutorConcept,
        masteryConcept: null,
      }
    }

    return empty
  } catch {
    return empty
  }
}

export function AdaptiveLearningPlan({
  sessionId,
  topicId,
  onStudy,
  onAssessment,
  onMistakes,
}: Props) {
  const [data, setData] = useState<{
    path: LearningPath
    progress: Progress
  } | null>(null)

  const [restored] = useState(() => loadAdaptiveNavigation(sessionId, topicId))

  const [tutorConcept, setTutorConcept] = useState<string | null>(restored.tutorConcept)

  const [masteryConcept, setMasteryConcept] = useState<string | null>(restored.masteryConcept)

  useEffect(() => {
    try {
      localStorage.setItem(
        adaptiveNavigationKey(sessionId, topicId),
        JSON.stringify({
          tutorConcept,
          masteryConcept,
        }),
      )
    } catch {
      // Navigation storage must not alter verified learner records.
    }
  }, [sessionId, topicId, tutorConcept, masteryConcept])
  const [error, setError] = useState('')
  const [revision, setRevision] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    Promise.all([
      learningEngineApi.getLearningPath(sessionId, controller.signal),
      learningEngineApi.getProgress(sessionId, controller.signal),
    ])
      .then(([path, progress]) => {
        if (controller.signal.aborted) return

        if (path.topic_id !== topicId || progress.topic_id !== topicId) {
          throw new Error('Learning session belongs to another subject.')
        }

        const validConcepts = new Set([
          ...path.steps.map((step) => step.concept_id),
          ...progress.mastered_concepts,
        ])

        setTutorConcept((current) => (current && validConcepts.has(current) ? current : null))

        setMasteryConcept((current) => (current && validConcepts.has(current) ? current : null))

        setData({ path, progress })
        setError('')
      })
      .catch((reason: unknown) => {
        if (controller.signal.aborted) return

        setError(
          reason instanceof Error ? reason.message : 'Unable to retrieve your learning plan.',
        )
      })

    return () => controller.abort()
  }, [sessionId, topicId, revision])

  function refresh() {
    setData(null)
    setError('')
    setRevision((value) => value + 1)
  }

  if (error) {
    return (
      <section className="student-card adaptive-state" role="alert">
        <h2>Learning plan unavailable</h2>
        <p>{error}</p>
        <p>Your saved progress has not been deleted.</p>
        <button className="primary-button" onClick={refresh}>
          Try again
        </button>
      </section>
    )
  }

  if (!data) {
    return (
      <section className="student-card adaptive-state" aria-busy="true">
        <p role="status">Preparing your personalized learning plan...</p>
      </section>
    )
  }

  if (masteryConcept) {
    return (
      <MasteryWorkspace
        key={`${sessionId}:${masteryConcept}`}
        sessionId={sessionId}
        conceptId={masteryConcept}
        title={
          data.path.steps.find((step) => step.concept_id === masteryConcept)?.title ??
          getLessons(topicId).find((lesson) => lesson.concept_id === masteryConcept)?.title ??
          'Mastery assessment'
        }
        onClose={() => {
          setMasteryConcept(null)
          refresh()
        }}
      />
    )
  }

  if (tutorConcept) {
    return (
      <PersonalizedTutor
        key={`${sessionId}:${tutorConcept}`}
        sessionId={sessionId}
        conceptId={tutorConcept}
        onClose={() => setTutorConcept(null)}
        onLesson={() => onStudy(tutorConcept)}
      />
    )
  }

  const { path, progress } = data
  const mastered = new Set(progress.mastered_concepts)
  const locked = new Set(progress.locked_concepts)
  const next = progress.next_concept_id

  const ordered = [...path.steps].sort((a, b) => a.position - b.position)
  const lessons = getLessons(topicId)
  const revisionConcepts = progress.mastered_concepts.filter(
    (id) => !ordered.some((step) => step.concept_id === id),
  )

  return (
    <div className="adaptive-workspace">
      <section className="student-card adaptive-overview">
        <div className="student-section-title">
          <div>
            <span className="student-kicker">Personalized roadmap</span>
            <h2>Your learning priorities</h2>
          </div>
          <button className="secondary-button" onClick={refresh}>
            Refresh progress
          </button>
        </div>

        <p>
          Generated from your diagnostic evidence, confidence, misconceptions and prerequisite
          relationships.
        </p>

        <div className="adaptive-metrics">
          <article>
            <Target size={20} />
            <strong>{progress.mastery_percentage}%</strong>
            <span>Verified mastery</span>
          </article>

          <article>
            <CheckCircle2 size={20} />
            <strong>
              {progress.mastered_count}/{progress.total_concepts}
            </strong>
            <span>Concepts mastered</span>
          </article>

          <article>
            <BookOpen size={20} />
            <strong>{progress.remaining_count}</strong>
            <span>Concepts remaining</span>
          </article>

          <article>
            <Clock size={20} />
            <strong>
              {progress.estimated_remaining_minutes == null
                ? 'Unavailable'
                : `${progress.estimated_remaining_minutes} min`}
            </strong>
            <span>Estimated remaining</span>
          </article>
        </div>

        <progress
          value={progress.mastery_percentage}
          max={100}
          aria-label="Verified mastery progress"
        />

        {progress.active_attempt_id && (
          <button
            className="primary-button"
            onClick={() => {
              const active = progress.attempts.find(
                (attempt) =>
                  attempt.attempt_id === progress.active_attempt_id && attempt.status === 'active',
              )

              if (active) setMasteryConcept(active.concept_id)
            }}
          >
            Resume unfinished assessment
          </button>
        )}

        {next && !locked.has(next) && (
          <button className="primary-button" onClick={() => setTutorConcept(next)}>
            Continue recommended concept <ArrowRight size={16} />
          </button>
        )}

        {progress.status === 'completed' && (
          <p role="status">
            All concepts in this learning session have been mastered. You can revisit any completed
            concept for revision.
          </p>
        )}
      </section>

      <section className="adaptive-roadmap" aria-label="Adaptive learning roadmap">
        {ordered.map((step) => {
          const complete = mastered.has(step.concept_id)
          const unavailable = !complete && locked.has(step.concept_id)
          const recommended = next === step.concept_id && !complete && !unavailable

          return (
            <article
              key={step.concept_id}
              className="student-card adaptive-step"
              data-recommended={recommended}
            >
              <div className="adaptive-position">
                {complete ? (
                  <CheckCircle2 size={22} />
                ) : unavailable ? (
                  <Lock size={19} />
                ) : (
                  step.position
                )}
              </div>

              <div className="adaptive-step-content">
                <div className="adaptive-step-labels">
                  <span>
                    {complete
                      ? 'Mastered'
                      : unavailable
                        ? 'Prerequisites required'
                        : actionLabels[step.action]}
                  </span>
                  {recommended && <span>Recommended next</span>}
                </div>

                <h3>{step.title}</h3>
                <p>{step.description}</p>

                <div className="adaptive-step-meta">
                  <span>{Math.round(step.diagnostic_score * 100)}% diagnostic accuracy</span>
                  <span>{Math.round(step.average_confidence * 100)}% confidence</span>
                  <span>{step.estimated_minutes} min</span>
                  <span>{step.priority} priority</span>
                </div>

                {!complete && step.reasons.length > 0 && (
                  <details>
                    <summary>Why this concept?</summary>
                    <ul>
                      {step.reasons.map((reason, index) => (
                        <li key={index}>{reason}</li>
                      ))}
                    </ul>
                  </details>
                )}

                {step.objectives.length > 0 && (
                  <details>
                    <summary>Learning objectives</summary>
                    <ul>
                      {step.objectives.map((objective, index) => (
                        <li key={index}>{objective}</li>
                      ))}
                    </ul>
                  </details>
                )}

                {unavailable && step.prerequisites.length > 0 && (
                  <p>
                    Review prerequisite concepts:{' '}
                    {step.prerequisites
                      .map((id) => ordered.find((item) => item.concept_id === id)?.title ?? id)
                      .join(', ')}
                  </p>
                )}
              </div>

              <button
                className={recommended ? 'primary-button' : 'secondary-button'}
                disabled={unavailable}
                onClick={() => setTutorConcept(step.concept_id)}
              >
                {complete ? 'Revise' : unavailable ? 'Locked' : 'Open concept'}
              </button>

              {(!unavailable || complete) && (
                <button
                  className="secondary-button"
                  onClick={() => setMasteryConcept(step.concept_id)}
                >
                  {complete ? 'View mastery result' : 'Verify mastery'}
                </button>
              )}
            </article>
          )
        })}
      </section>

      {revisionConcepts.length > 0 && (
        <section className="student-card adaptive-roadmap" aria-label="Completed concept revision">
          <div className="student-section-title">
            <div>
              <span className="student-kicker">Revision library</span>
              <h2>Mastered concepts</h2>
              <p>Revisit verified concepts without resetting your progress.</p>
            </div>
          </div>

          {revisionConcepts.map((conceptId) => (
            <article className="student-list-row" key={conceptId}>
              <div>
                <strong>
                  {lessons.find((lesson) => lesson.concept_id === conceptId)?.title ?? conceptId}
                </strong>
                <p>Verified mastery</p>
              </div>

              <div className="student-actions">
                <button className="secondary-button" onClick={() => onStudy(conceptId)}>
                  Revise lesson
                </button>
                <button className="secondary-button" onClick={() => setTutorConcept(conceptId)}>
                  Open tutor
                </button>
                <button className="secondary-button" onClick={() => setMasteryConcept(conceptId)}>
                  View mastery result
                </button>
              </div>
            </article>
          ))}
        </section>
      )}

      <div className="student-actions">
        <button className="secondary-button" onClick={onAssessment}>
          Assessment history
        </button>
        <button className="secondary-button" onClick={onMistakes}>
          Review mistakes
        </button>
      </div>
    </div>
  )
}
