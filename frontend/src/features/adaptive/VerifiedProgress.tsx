import { RevisionQueue } from './RevisionQueue'
import { useEffect, useState } from 'react'
import { learningEngineApi } from '../../services/api/learning-engine'

type Progress = Awaited<ReturnType<typeof learningEngineApi.getProgress>>

interface Session {
  sessionId: string
  topicId: string
  title: string
}

interface Props {
  sessions: Session[]
  onResume: (sessionId: string, conceptId?: string) => void
}

type Entry =
  | { session: Session; progress: Progress; error: null }
  | { session: Session; progress: null; error: string }

export function VerifiedProgress({ sessions, onResume }: Props) {
  const sessionKey = JSON.stringify(sessions)
  const [entries, setEntries] = useState<Entry[]>([])
  const [loadedKey, setLoadedKey] = useState('')
  const [revision, setRevision] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    const requested = JSON.parse(sessionKey) as Session[]

    async function load() {
      const results: Entry[] = []

      // Limit concurrent requests to protect the local backend.
      for (let index = 0; index < requested.length; index += 4) {
        if (controller.signal.aborted) return

        const batch = await Promise.all(
          requested.slice(index, index + 4).map(async (session): Promise<Entry> => {
            try {
              const progress = await learningEngineApi.getProgress(
                session.sessionId,
                controller.signal,
              )

              if (
                progress.topic_id !== session.topicId ||
                progress.session_id !== session.sessionId
              ) {
                throw new Error('Learning session mismatch.')
              }

              return { session, progress, error: null }
            } catch (reason: unknown) {
              return {
                session,
                progress: null,
                error: reason instanceof Error ? reason.message : 'Progress unavailable.',
              }
            }
          }),
        )

        results.push(...batch)
      }

      if (!controller.signal.aborted) {
        setEntries(results)
        setLoadedKey(sessionKey)
      }
    }

    void load()
    return () => controller.abort()
  }, [sessionKey, revision])

  const loading = loadedKey !== sessionKey
  const verified = loading ? [] : entries.filter((entry) => entry.progress)

  const subjects = new Map<
    string,
    {
      title: string
      concepts: Set<string>
      total: number
      sessions: number
    }
  >()

  for (const entry of verified) {
    if (!entry.progress) continue

    const existing = subjects.get(entry.session.topicId) ?? {
      title: entry.session.title,
      concepts: new Set<string>(),
      total: 0,
      sessions: 0,
    }

    for (const concept of entry.progress.mastered_concepts) {
      existing.concepts.add(concept)
    }

    existing.total = Math.max(existing.total, entry.progress.total_concepts)

    existing.sessions += 1

    subjects.set(entry.session.topicId, existing)
  }

  const mastered = [...subjects.values()].reduce(
    (total, subject) => total + subject.concepts.size,
    0,
  )

  const concepts = [...subjects.values()].reduce((total, subject) => total + subject.total, 0)

  const percentage = concepts > 0 ? Math.round((mastered / concepts) * 100) : 0

  if (sessions.length === 0) return null

  return (
    <section className="student-card verified-progress">
      <div className="student-section-title">
        <div>
          <span className="student-kicker">Verified learning outcomes</span>
          <h2>Concept mastery</h2>
        </div>

        <button
          className="secondary-button"
          onClick={() => {
            setLoadedKey('')
            setRevision((value) => value + 1)
          }}
        >
          Refresh mastery
        </button>
      </div>

      <p>
        Mastery is independently assessed by the backend. Lesson completion and diagnostic scores
        are separate.
      </p>

      {loading ? (
        <p role="status">Retrieving verified progress...</p>
      ) : (
        <>
          {concepts > 0 && (
            <div className="verified-progress-summary">
              <strong className="student-score">{percentage}%</strong>
              <p>
                {mastered} of {concepts} unique concepts mastered across {subjects.size} subjects
                and {verified.length} verified assessment sessions.
              </p>
              <progress value={percentage} max={100} aria-label="Verified concept mastery" />
            </div>
          )}

          {entries.some((entry) => entry.error) && (
            <p role="status">
              Some sessions could not be verified. Unavailable progress is excluded from the total.
            </p>
          )}

          <RevisionQueue
            entries={entries}
            onResume={onResume}
            onRefresh={() => {
              setLoadedKey('')
              setRevision((value) => value + 1)
            }}
          />

          {subjects.size > 0 && (
            <section
              className="verified-progress-summary"
              aria-label="Consolidated subject mastery"
            >
              <h3>Lifetime verified mastery</h3>
              <p>
                Previously verified concepts remain visible after a new diagnostic. Each concept is
                counted only once per subject.
              </p>

              {[...subjects.entries()].map(([topicId, subject]) => {
                const percent =
                  subject.total > 0 ? Math.round((subject.concepts.size / subject.total) * 100) : 0

                return (
                  <article className="verified-progress-row" key={topicId}>
                    <div>
                      <h3>{subject.title}</h3>
                      <p>
                        {subject.concepts.size}/{subject.total} unique concepts mastered
                      </p>
                      <progress
                        value={percent}
                        max={100}
                        aria-label={`${subject.title} lifetime mastery`}
                      />
                      <small>
                        {percent}% verified across {subject.sessions} sessions
                      </small>
                    </div>
                  </article>
                )
              })}
            </section>
          )}

          <div className="student-section-title">
            <div>
              <h3>Assessment session history</h3>
              <p>Open an individual learning roadmap or recover an unfinished assessment.</p>
            </div>
          </div>

          {entries.map(({ session, progress, error }) => {
            const active = progress?.attempts.find(
              (attempt) =>
                attempt.attempt_id === progress.active_attempt_id && attempt.status === 'active',
            )

            return (
              <article className="verified-progress-row" key={session.sessionId}>
                <div>
                  <h3>{session.title}</h3>

                  {progress ? (
                    <>
                      <p>
                        {progress.mastered_count}/{progress.total_concepts} concepts mastered
                      </p>

                      <progress
                        value={progress.mastery_percentage}
                        max={100}
                        aria-label={`${session.title} verified mastery`}
                      />

                      <small>{progress.mastery_percentage}% verified in this session</small>

                      {active && <p>Unfinished mastery assessment available.</p>}
                    </>
                  ) : (
                    <p role="status">{error}</p>
                  )}
                </div>

                <button
                  className={active ? 'primary-button' : 'secondary-button'}
                  onClick={() => onResume(session.sessionId, active?.concept_id)}
                >
                  {active ? 'Resume mastery assessment' : 'Open learning roadmap'}
                </button>
              </article>
            )
          })}
        </>
      )}
    </section>
  )
}
