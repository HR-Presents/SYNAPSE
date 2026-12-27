import { LearningPilot } from './LearningPilot'
import { DecisionExplorer } from './DecisionExplorer'
import { useEffect, useRef, useState } from 'react'
import { z } from 'zod'
import { getLesson, getLessons, resolveCurriculumTopic } from '../learning-library/curriculum'
import type { Subject } from '../topics/catalog'
import { studioApi, Turn, type ChatTurn, type EvaluationReport } from './studio-api'
import './study-studio.css'

type Session = { sessionId: string; topicId: string; title: string }
const message = (reason: unknown) =>
  reason instanceof Error ? reason.message : 'Request failed. Please retry.'

function readTurns(key: string): ChatTurn[] {
  try {
    return z
      .array(Turn)
      .parse(JSON.parse(localStorage.getItem(key) ?? '[]'))
      .slice(-30)
  } catch {
    return []
  }
}

function Conversation({
  topic,
  concept,
  session,
}: {
  topic: string
  concept: string
  session: string | null
}) {
  const key = 'synapse:study-chat:v1:' + topic + ':' + concept + ':' + (session ?? 'general')
  const [turns, setTurns] = useState(() => readTurns(key))
  const [question, setQuestion] = useState('')
  const [useAI, setUseAI] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const pending = useRef<AbortController | null>(null)
  useEffect(() => () => pending.current?.abort(), [])

  function store(next: ChatTurn[]) {
    setTurns(next)
    try {
      localStorage.setItem(key, JSON.stringify(next))
    } catch {
      setError('Browser storage is unavailable; this conversation may not survive a restart.')
    }
  }

  async function send() {
    const text = question.trim()
    if (!text || pending.current) return
    const controller = new AbortController()
    pending.current = controller
    setBusy(true)
    setError('')
    try {
      const reply = await studioApi.ask(
        {
          topic_id: topic,
          concept_id: concept,
          question: text,
          session_id: session,
          use_ai: useAI,
          history: turns.slice(-3).map(({ question, answer }) => ({ question, answer })),
        },
        controller.signal,
      )
      if (!controller.signal.aborted) {
        store([...turns, { ...reply, question: text }].slice(-30))
        setQuestion('')
      }
    } catch (reason) {
      if (!controller.signal.aborted) setError(message(reason))
    } finally {
      pending.current = null
      if (!controller.signal.aborted) setBusy(false)
    }
  }

  return (
    <div className="studio-conversation">
      <div className="studio-toolbar">
        <label>
          <input
            type="checkbox"
            checked={useAI}
            disabled={busy}
            onChange={(event) => setUseAI(event.target.checked)}
          />{' '}
          Use local AI
        </label>
        <button
          className="secondary-button"
          disabled={busy || !turns.length}
          onClick={() => {
            if (window.confirm('Clear this conversation?')) store([])
          }}
        >
          Clear conversation
        </button>
      </div>
      <p className="studio-note">
        Questions are sent to the local backend. History stays in this browser.
        {session ? ' The selected session provides diagnostic context.' : ''} AI explanations can be
        incorrect.
      </p>
      <div
        className="studio-messages"
        role="log"
        aria-label="Study conversation"
        aria-live="polite"
        aria-relevant="additions text"
        tabIndex={0}
      >
        {!turns.length && (
          <p className="studio-note">
            Ask for an explanation, a worked example, or clarification about this concept.
          </p>
        )}
        {turns.map((turn, index) => (
          <article className="studio-turn" key={index}>
            <p className="studio-question">
              <strong>You</strong>
              <br />
              {turn.question}
            </p>
            <div className="studio-answer">
              <strong>
                {turn.source === 'local_ai' ? 'Local AI · curriculum context' : 'Curated reference'}
              </strong>
              <p>{turn.answer}</p>
              <small>
                References: {turn.reference_ids.map((id) => getLesson(id)?.title ?? id).join(', ')}
              </small>
            </div>
          </article>
        ))}
        {busy && <p role="status">Preparing your answer…</p>}
      </div>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          void send()
        }}
      >
        <label htmlFor="studio-question">Your question</label>
        <textarea
          id="studio-question"
          rows={3}
          value={question}
          maxLength={600}
          onChange={(event) => setQuestion(event.target.value)}
          disabled={busy}
          placeholder="What would you like to understand?"
        />
        <button className="primary-button" disabled={busy || !question.trim()}>
          {busy ? 'Working…' : 'Ask SYNAPSE'}
        </button>
      </form>
      {error && <p role="alert">{error}</p>}
    </div>
  )
}

export function AskSynapse({
  subjects,
  selected,
  sessions,
}: {
  subjects: Subject[]
  selected: Subject | null
  sessions: Session[]
}) {
  const [subjectId, setSubjectId] = useState(selected?.id ?? subjects[0]?.id ?? '')
  const subject = subjects.find((item) => item.id === subjectId)
  const topic = resolveCurriculumTopic(subject?.id ?? '') ?? ''
  const lessons = getLessons(topic)
  const [selectedConcept, setConcept] = useState('')
  const concept =
    lessons.find((item) => item.concept_id === selectedConcept)?.concept_id ??
    lessons[0]?.concept_id
  const [selectedSession, setSession] = useState('')
  const matching = sessions.filter((item) => item.topicId === topic)
  const session = matching.find((item) => item.sessionId === selectedSession)?.sessionId ?? null
  return (
    <section className="student-card studio">
      <h1>Ask SYNAPSE</h1>
      <div className="studio-selects">
        <label>
          Subject
          <select
            value={subjectId}
            onChange={(event) => {
              setSubjectId(event.target.value)
              setConcept('')
              setSession('')
            }}
          >
            {subjects.map((item) => (
              <option key={item.id} value={item.id}>
                {item.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          Concept
          <select value={concept ?? ''} onChange={(event) => setConcept(event.target.value)}>
            {lessons.map((lesson) => (
              <option key={lesson.concept_id} value={lesson.concept_id}>
                {lesson.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          Learning context
          <select value={session ?? ''} onChange={(event) => setSession(event.target.value)}>
            <option value="">General study</option>
            {matching.map((item, index) => (
              <option key={item.sessionId} value={item.sessionId}>
                Saved session {index + 1}
              </option>
            ))}
          </select>
        </label>
      </div>
      {concept && (
        <Conversation
          key={topic + ':' + concept + ':' + session}
          topic={topic}
          concept={concept}
          session={session}
        />
      )}
    </section>
  )
}

const percent = (value: number | null) =>
  value === null ? 'Not measured' : Math.round(value * 100) + '%'
const consentKey = 'synapse:evaluation-consent:v1'
function readConsent(): string[] {
  try {
    return z.array(z.string()).parse(JSON.parse(localStorage.getItem(consentKey) ?? '[]'))
  } catch {
    return []
  }
}

export function EvaluationDashboard({ sessions }: { sessions: Session[] }) {
  const [consented, setConsented] = useState(readConsent)
  const [revision, refresh] = useState(0)
  const [report, setReport] = useState<EvaluationReport | null>(null)
  const [error, setError] = useState('')
  const [storageWarning, setStorageWarning] = useState('')
  const [loaded, setLoaded] = useState('')
  const ids = sessions
    .filter((item) => consented.includes(item.sessionId))
    .slice(0, 50)
    .map((item) => item.sessionId)
  const requestKey = JSON.stringify(ids)
  const identity = requestKey + ':' + revision
  useEffect(() => {
    const selected = JSON.parse(requestKey) as string[]
    if (!selected.length) return
    const controller = new AbortController()
    void studioApi
      .evaluate(selected, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) {
          setReport(result)
          setError('')
          setLoaded(identity)
        }
      })
      .catch((reason: unknown) => {
        if (!controller.signal.aborted) {
          setReport(null)
          setError(message(reason))
          setLoaded(identity)
        }
      })
    return () => controller.abort()
  }, [requestKey, identity])

  function update(id: string, enabled: boolean) {
    const next = enabled
      ? [...new Set([...consented, id])]
      : consented.filter((item) => item !== id)
    setConsented(next)
    try {
      localStorage.setItem(consentKey, JSON.stringify(next))
      setStorageWarning('')
    } catch {
      setStorageWarning('Evaluation preferences could not be saved.')
    }
  }
  const ready = ids.length > 0 && loaded === identity ? report : null
  function download() {
    if (!ready) return
    const blob = new Blob(
      [JSON.stringify({ ...ready, exported_at: new Date().toISOString() }, null, 2)],
      { type: 'application/json' },
    )
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'SYNAPSE-learning-evidence.json'
    anchor.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return (
    <section className="student-card studio">
      <h1>Learning evidence</h1>
      <DecisionExplorer sessions={sessions} />
      <LearningPilot />
      <p>
        Choose saved sessions to include. Scores and mastery attempts are retrieved automatically
        from the local backend.
      </p>
      <p className="studio-note">
        Only include sessions whose learners agree to evaluation. No names, raw answers, chat
        messages or session IDs appear in exports.
      </p>
      {!sessions.length && (
        <p role="status">Complete a diagnostic assessment to make a session available here.</p>
      )}
      <div className="studio-consent">
        {sessions.slice(0, 50).map((item, index) => (
          <label key={item.sessionId}>
            <input
              type="checkbox"
              checked={consented.includes(item.sessionId)}
              onChange={(event) => update(item.sessionId, event.target.checked)}
            />
            {item.title} · saved session {index + 1}
          </label>
        ))}
      </div>
      {sessions.length > 50 && <p>Showing the 50 most recent saved sessions.</p>}
      {storageWarning && <p role="alert">{storageWarning}</p>}
      <div className="studio-toolbar">
        <button
          className="secondary-button"
          disabled={!ids.length}
          onClick={() => refresh((n) => n + 1)}
        >
          Refresh evidence
        </button>
        <button className="primary-button" disabled={!ready?.sessions.length} onClick={download}>
          Export evidence JSON
        </button>
      </div>
      {ids.length > 0 && loaded !== identity && <p role="status">Retrieving learning evidence…</p>}
      {loaded === identity && ids.length > 0 && error && <p role="alert">{error}</p>}
      {ready && (
        <>
          <div className="studio-stats">
            <div>
              <strong>{ready.sessions.length}</strong>Verified sessions
            </div>
            <div>
              <strong>
                {ready.sessions.reduce((n, item) => n + item.mastered_count, 0)}/
                {ready.sessions.reduce((n, item) => n + item.total_concepts, 0)}
              </strong>
              Concepts mastered
            </div>
            <div>
              <strong>
                {ready.sessions.reduce(
                  (n, item) => n + item.passed_attempts + item.failed_attempts,
                  0,
                )}
              </strong>
              Completed mastery attempts
            </div>
          </div>
          {!!ready.unavailable_count && (
            <p role="status">{ready.unavailable_count} sessions unavailable and excluded.</p>
          )}
          <div
            className="studio-table"
            role="region"
            aria-label="Learning evidence table"
            tabIndex={0}
          >
            <table>
              <thead>
                <tr>
                  <th>Session / subject</th>
                  <th>Diagnostic</th>
                  <th>Confidence</th>
                  <th>Misconception findings</th>
                  <th>Mastery</th>
                  <th>Passed / failed / active</th>
                </tr>
              </thead>
              <tbody>
                {ready.sessions.map((item) => (
                  <tr key={item.session_label}>
                    <td>
                      {item.session_label}
                      <br />
                      {item.topic_id}
                    </td>
                    <td>
                      {percent(item.diagnostic_score)} ({item.diagnostic_answered}/
                      {item.diagnostic_total} answered)
                    </td>
                    <td>{percent(item.average_confidence)}</td>
                    <td>{item.misconception_findings ?? 'Not measured'}</td>
                    <td>
                      {item.mastered_count}/{item.total_concepts}
                    </td>
                    <td>
                      {item.passed_attempts} / {item.failed_attempts} / {item.active_attempts}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="studio-note">{ready.interpretation}</p>
        </>
      )}
    </section>
  )
}
