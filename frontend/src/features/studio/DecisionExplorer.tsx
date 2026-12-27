import { useEffect, useRef, useState } from 'react'
import { learningEngineApi } from '../../services/api/learning-engine'
import { intelligenceApi } from '../../services/api/intelligence'

type Session = { sessionId: string; topicId: string; title: string }
async function load(session: Session, signal: AbortSignal) {
  const progress = await learningEngineApi.getProgress(session.sessionId, signal)
  if (progress.topic_id !== session.topicId) throw new Error('Subject mismatch.')
  if (!progress.diagnostic_completed) return { progress, path: null, report: null }
  const [path, report] = await Promise.all([
    learningEngineApi.getLearningPath(session.sessionId, signal),
    intelligenceApi.getMisconceptions(session.sessionId, signal),
  ])
  if (path.topic_id !== session.topicId || report.topic_id !== session.topicId)
    throw new Error('Subject mismatch.')
  return { progress, path, report }
}
type Snapshot = Awaited<ReturnType<typeof load>>
const pct = (value: number | null) => value === null ? 'Not measured' : `${Math.round(value * 100)}%`

function Journey({ data, label }: { data: Snapshot; label: string }) {
  const { progress, path, report } = data
  return <article className="decision-journey">
    <h3>{label}</h3>
    <p>Diagnostic: {pct(progress.diagnostic_score ?? null)} · Mastery: {progress.mastered_count}/{progress.total_concepts}</p>
    <p>Next action: {progress.next_action.replaceAll('_', ' ')}</p>
    {!path && <p>Complete diagnostics to unlock evidence-based recommendations.</p>}
    {path && <>
      <p>{path.estimated_minutes} estimated minutes remaining · {path.remediation_concepts} remediation concepts</p>
      <h4>Recommended learning sequence</h4>
      {!path.steps.length && <p>All concepts verified.</p>}
      {path.steps.map(step => <details key={step.concept_id}>
        <summary>{step.position}. {step.title} — {step.action.replaceAll('_', ' ')}</summary>
        <p>Diagnostic: {pct(step.diagnostic_score)} · Confidence: {pct(step.average_confidence)} · Priority: {step.priority_score.toFixed(1)}/100</p>
        <ul>{step.reasons.map((reason, i) => <li key={i}>{reason}</li>)}</ul>
        <p>Prerequisites: {step.prerequisites.join(', ') || 'None'}</p>
        <p>Pending dependencies: {step.depends_on.join(', ') || 'None'}</p>
        <p>Mastery assessment required before progression.</p>
      </details>)}
      <h4>Misconception evidence</h4>
      {!report?.findings.length && <p>No mapped misconception findings in this diagnostic.</p>}
      {report?.findings.map(finding => <details key={finding.code}>
        <summary>{finding.label} — {finding.strength} evidence</summary>
        <p>{finding.evidence_count} observations · {finding.high_confidence_count} high-confidence observations</p>
        {report.evidence.filter(answer => finding.question_ids.includes(answer.question_id)).map(answer => <div key={answer.question_id}>
          <p>Concept: {answer.concept_id} · Confidence: {pct(answer.confidence)} · {answer.classification.replaceAll('_', ' ')}</p>
          <p>Correction: {answer.correction}</p>
        </div>)}
      </details>)}
    </>}
    <h4>Recorded mastery attempts</h4>
    {!progress.attempts.length && <p>No mastery attempts recorded.</p>}
    <ol>{progress.attempts.map(attempt => <li key={attempt.attempt_id}>{attempt.concept_id}: {attempt.status} ({pct(attempt.score ?? null)})</li>)}</ol>
  </article>
}

export function DecisionExplorer({ sessions }: { sessions: Session[] }) {
  const [first, setFirst] = useState('')
  const [second, setSecond] = useState('')
  const [consent, setConsent] = useState(false)
  const [result, setResult] = useState<Snapshot[]>([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const pending = useRef<AbortController | null>(null)
  useEffect(() => () => pending.current?.abort(), [])
  const a = sessions.find(s => s.sessionId === first)
  const candidates = sessions.filter(s => s.topicId === a?.topicId && s.sessionId !== first)
  const b = candidates.find(s => s.sessionId === second)
  function reset() {
    pending.current?.abort()
    pending.current = null
    setBusy(false)
    setResult([])
    setError('')
    setConsent(false)
  }
  async function inspect() {
    if (!a || !consent || pending.current) return
    const controller = new AbortController()
    pending.current = controller
    setBusy(true)
    setError('')
    setResult([])
    try {
      const snapshots = await Promise.all([a, ...(b ? [b] : [])].map(s => load(s, controller.signal)))
      if (!controller.signal.aborted) setResult(snapshots)
    } catch (reason) {
      if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : 'Unable to retrieve evidence.')
    } finally {
      if (pending.current === controller) {
        pending.current = null
        setBusy(false)
      }
    }
  }
  return <section className="decision-explorer" aria-label="Adaptive decision explorer">
    <h2>Adaptive decision explorer</h2>
    <p>Inspect the actual diagnostic evidence and compare two saved journeys in the same subject. Findings are hypotheses, not diagnoses of a learner.</p>
    <div className="studio-selects">
      <label>First learning session<select value={first} onChange={e => { reset(); setFirst(e.target.value); setSecond('') }}>
        <option value="">Choose a session</option>
        {sessions.map((s, i) => <option key={s.sessionId} value={s.sessionId}>{s.title} · session {i + 1}</option>)}
      </select></label>
      <label>Comparison session<select value={second} disabled={!a} onChange={e => { reset(); setSecond(e.target.value) }}>
        <option value="">Single journey</option>
        {candidates.map(s => <option key={s.sessionId} value={s.sessionId}>{s.title} · session {sessions.indexOf(s) + 1}</option>)}
      </select></label>
    </div>
    <label className="decision-consent"><input type="checkbox" checked={consent} onChange={e => { reset(); setConsent(e.target.checked) }} /> I have permission to inspect these learning records.</label>
    <button className="secondary-button" disabled={!a || !consent || busy} onClick={() => void inspect()}>{busy ? 'Retrieving evidence…' : 'Inspect learning decisions'}</button>
    {error && <p role="alert">{error}</p>}
    {busy && <p role="status">Retrieving current learning decisions.</p>}
    {consent && a && result.length > 0 && <div className="decision-grid">{result.map((data, i) => <Journey key={i} data={data} label={`Journey ${i + 1}`} />)}</div>}
    <p className="studio-note">Current roadmap snapshots and recorded attempts only. Sessions may belong to the same person; differences do not establish learning gains or causal impact.</p>
  </section>
}
