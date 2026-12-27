import { MasteryWorkspace } from './MasteryWorkspace'
import { useEffect, useState } from 'react'
import { getLesson } from '../learning-library/curriculum'
import type { learningEngineApi } from '../../services/api/learning-engine'

type Progress = Awaited<ReturnType<typeof learningEngineApi.getProgress>>

type Entry = {
  session: {
    sessionId: string
    topicId: string
    title: string
  }
  progress: Progress | null
  error: string | null
}

interface Props {
  onRefresh: () => void
  entries: Entry[]
  onResume: (sessionId: string, conceptId?: string) => void
}

export function RevisionQueue({ entries, onResume, onRefresh }: Props) {
  const [now, setNow] = useState(() => Date.now())
  const [showUpcoming, setShowUpcoming] = useState(false)
  const [selected, setSelected] = useState<{
    sessionId: string
    conceptId: string
    title: string
  } | null>(null)

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30000)
    return () => window.clearInterval(timer)
  }, [])

  const rows = entries.flatMap(({ session, progress }) =>
    (progress?.revision_schedule ?? []).map((item) => ({
      ...item,
      session,
      mastered: progress?.mastered_concepts.includes(item.concept_id) ?? false,
      due: Date.parse(item.due_at),
      active:
        progress?.attempts.some(
          (attempt) => attempt.concept_id === item.concept_id && attempt.status === 'active',
        ) ?? false,
    })),
  )

  const unique = new Map<string, (typeof rows)[number]>()

  for (const row of rows) {
    const key = row.session.sessionId + ':' + row.concept_id
    const previous = unique.get(key)

    if (
      !previous ||
      Date.parse(row.completed_at) > Date.parse(previous.completed_at) ||
      (row.completed_at === previous.completed_at && row.attempt_id > previous.attempt_id)
    ) {
      unique.set(key, row)
    }
  }

  const schedule = [...unique.values()].sort(
    (a, b) => a.due - b.due || a.concept_id.localeCompare(b.concept_id),
  )

  const due = schedule.filter((item) => item.active || item.due <= now)
  const upcoming = schedule.filter((item) => !item.active && item.due > now)
  const visible = showUpcoming ? schedule : due

  if (selected) {
    return (
      <section aria-label="Retention assessment">
        <h2>Retention assessment</h2>
        <p>This assessment measures recall. Your historical mastery will not be erased.</p>
        <MasteryWorkspace
          key={selected.sessionId + ':' + selected.conceptId}
          sessionId={selected.sessionId}
          conceptId={selected.conceptId}
          title={selected.title}
          retention
          onClose={() => {
            setSelected(null)
            onRefresh()
          }}
        />
      </section>
    )
  }

  return (
    <section className="verified-progress-summary" aria-label="Adaptive revision queue">
      <div className="student-section-title">
        <div>
          <span className="student-kicker">Long-term learning</span>
          <h3>Adaptive revision</h3>
        </div>
        <button
          className="secondary-button"
          aria-pressed={showUpcoming}
          onClick={() => setShowUpcoming((value) => !value)}
        >
          {showUpcoming ? 'Show due only' : 'Include upcoming'}
        </button>
      </div>

      <p>
        {due.length} due or unfinished / {upcoming.length} upcoming
      </p>

      <p>
        Revision dates are based on verified assessment performance. Historical mastery remains
        separate from current retention.
      </p>

      {entries.some((entry) => entry.error) && (
        <p role="status">Some sessions are unavailable. Their revisions are excluded.</p>
      )}

      {!schedule.length && <p>Complete a mastery assessment to establish a revision schedule.</p>}

      {!!schedule.length && !visible.length && <p>No revisions are currently due.</p>}

      {visible.map((item) => (
        <article
          className="verified-progress-row"
          key={item.session.sessionId + ':' + item.concept_id}
        >
          <div>
            <span className="student-kicker">{item.session.title}</span>
            <h3>{getLesson(item.concept_id)?.title ?? item.concept_id}</h3>

            <p>
              {item.active
                ? 'Unfinished assessment'
                : item.due <= now
                  ? 'Review due'
                  : 'Upcoming review'}
              {' / '}
              {Math.round(item.score * 100)}% latest assessment
            </p>

            <p>{item.reason}</p>

            <small>Scheduled: {new Date(item.due_at).toLocaleString()}</small>

            <p>
              {item.mastered
                ? 'Historical mastery verified'
                : 'Mastery not yet verified in this session'}
            </p>
          </div>

          <button
            className={item.due <= now ? 'primary-button' : 'secondary-button'}
            onClick={() => {
              if (item.mastered) {
                setSelected({
                  sessionId: item.session.sessionId,
                  conceptId: item.concept_id,
                  title: getLesson(item.concept_id)?.title ?? item.concept_id,
                })
              } else {
                onResume(item.session.sessionId, item.concept_id)
              }
            }}
          >
            {item.mastered
              ? item.active
                ? 'Resume retention'
                : 'Test retention'
              : 'Open learning roadmap'}
          </button>
        </article>
      ))}

      <small>
        Latest completed assessment per session and concept. Revision intervals are scheduling
        recommendations, not measured probabilities of forgetting.
      </small>
    </section>
  )
}
