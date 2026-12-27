import { useState, useEffect } from 'react'
import { z } from 'zod'
import { pilotForms } from './pilot-bank'
const key = 'synapse:linux-pilot:v1'
const resultSchema = z.object({ score: z.number().min(0).max(1), brier: z.number().min(0).max(1), at: z.number(), form: z.number().int().min(0).max(1) })
const schema = z.array(resultSchema).max(3)
type Result = z.infer<typeof resultSchema>
function load(): Result[] { try { return schema.parse(JSON.parse(localStorage.getItem(key) ?? '[]')) } catch { return [] } }
export function LearningPilot() {
  const [results, setResults] = useState(load)
  const [consent, setConsent] = useState(false)
  const [answers, setAnswers] = useState<Record<number, number>>({})
  const [confidence, setConfidence] = useState<Record<number, number>>({})
  const [error, setError] = useState('')
  const stage = results.length
  const form = stage === 0 ? 0 : 1
  const questions = pilotForms[form]
  const due = results[1] ? results[1].at + 86400000 : 0
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(Date.now())
    }, 1000)

    return () => window.clearInterval(timer)
  }, [])

  const ready = stage < 3 && (stage !== 2 || now >= due)
  function submit() {
    if (!consent || !ready || questions.some((_, i) => answers[i] === undefined || confidence[i] === undefined)) return
    const score = questions.reduce((sum, q, i) => sum + Number(answers[i] === q.correct), 0) / questions.length
    const brier = questions.reduce((sum, q, i) => sum + (confidence[i] - Number(answers[i] === q.correct)) ** 2, 0) / questions.length
    const next = [...results, { score, brier, at: Date.now(), form }]
    try { localStorage.setItem(key, JSON.stringify(next)); setResults(next); setAnswers({}); setConfidence({}); setError('') } catch { setError('Could not save results. Please retry.') }
  }
  function download() {
    const blob = new Blob([JSON.stringify({ protocol: 'linux-pilot-v1', results, interpretation: 'Uncontrolled paired assessment; forms not independently equated; delayed test repeats post form. No causal inference.' }, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = 'synapse-linux-pilot.json'; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return <section className="decision-explorer" aria-label="Linux learning pilot">
    <h2>Learning outcomes pilot · Linux</h2>
    <p>Complete the baseline before studying Linux, then complete the post-assessment without notes. Return after 24 hours for a delayed recall check. One participant per browser profile; no names collected.</p>
    <p>Separate authored questions, matched by concept. Forms are not independently validated. Delayed recall repeats the post form; practice effects are possible.</p>
    {results.map((r, i) => <p key={i}>{['Baseline', 'Post-assessment', 'Delayed recall'][i]}: {(r.score * 100).toFixed(1)}% · Brier error {r.brier.toFixed(3)} (lower is better)</p>)}
    {stage >= 2 && <p>Observed score change: {((results[1].score - results[0].score) * 100).toFixed(1)} percentage points. This does not establish causal impact.</p>}
    {stage === 2 && !ready && <p>Delayed check available after {new Date(due).toLocaleString()}. Reopen this page then.</p>}
    {ready && <><h3>{['Baseline', 'Post-assessment', 'Delayed recall'][stage]}</h3><label><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} /> I voluntarily agree to store my assessment results on this browser.</label>
    {consent && <>{questions.map((q, i) => <fieldset key={`${stage}-${i}`}><legend>{i + 1}. {q.question}</legend>{q.options.map((option, j) => <label key={j} style={{display:'block'}}><input type="radio" name={`pilot-${stage}-${i}`} checked={answers[i] === j} onChange={() => setAnswers(old => ({...old, [i]: j}))} /> {option}</label>)}<label>Confidence <select value={confidence[i] ?? ''} onChange={e => setConfidence(old => ({...old, [i]: Number(e.target.value)}))}><option value="" disabled>Choose confidence</option>{[0.33, 0.5, 0.75, 1].map(c => <option key={c} value={c}>{Math.round(c * 100)}%</option>)}</select></label></fieldset>)}<button className="primary-button" disabled={questions.some((_, i) => answers[i] === undefined || confidence[i] === undefined)} onClick={submit}>Save assessment</button></>}</>}
    {error && <p role="alert">{error}</p>}
    {stage > 0 && <><button className="secondary-button" onClick={download}>Export pilot results</button><button className="secondary-button" onClick={() => { if (window.confirm('Delete this pilot record from this browser?')) { try { localStorage.removeItem(key); setResults([]); setAnswers({}); setConfidence({}); setConsent(false); setError('') } catch { setError('Could not delete results.') } } }}>Delete pilot record</button></>}
  </section>
}
