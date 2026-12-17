import { useMemo, useState } from 'react'
import { ArrowRight, CheckCircle2, CircleAlert, Lightbulb, Target } from 'lucide-react'

import {
  calculateUnderstandingAnalytics,
  HIGH_CONFIDENCE_THRESHOLD,
} from './understanding-analytics'

import type { MisconceptionReport, ValidatedKnowledgeGraph } from '../../schemas/intelligence'

import './UnderstandingAnalytics.css'

interface Props {
  graph: ValidatedKnowledgeGraph
  report: MisconceptionReport
  selectedId: string | null
  onSelect: (id: string) => void
}

const categories = [
  {
    key: 'correctHigh',
    title: 'Correct and confident',
    detail: 'Keep building on this knowledge.',
    tone: 'green',
  },
  {
    key: 'correctLower',
    title: 'Correct but less confident',
    detail: 'Practice to strengthen your confidence.',
    tone: 'blue',
  },
  {
    key: 'incorrectHigh',
    title: 'Confident but incorrect',
    detail: 'Review these mistakes carefully.',
    tone: 'amber',
  },
  {
    key: 'incorrectLower',
    title: 'Incorrect and less confident',
    detail: 'Revisit the foundations with guided practice.',
    tone: 'red',
  },
] as const

type Category = (typeof categories)[number]['key']

function percent(value: number | null) {
  return value === null ? 'Not assessed' : `${Math.round(value * 100)}%`
}

export function UnderstandingAnalytics({ graph, report, selectedId, onSelect }: Props) {
  const data = useMemo(() => calculateUnderstandingAnalytics(graph, report), [graph, report])

  const [active, setActive] = useState<Category | null>(null)

  const incorrect = data.totalAnswers - data.correctAnswers

  const evidence = report.evidence.filter((answer) => {
    const high = answer.confidence >= HIGH_CONFIDENCE_THRESHOLD

    const category: Category = answer.correct
      ? high
        ? 'correctHigh'
        : 'correctLower'
      : high
        ? 'incorrectHigh'
        : 'incorrectLower'

    return category === active
  })

  return (
    <section className="student-report" aria-label="Understanding analytics">
      <header className="sr-heading">
        <span>YOUR LEARNING REPORT</span>
        <h2>Let's understand your results.</h2>
        <p>Discover what you know, where you struggled, and what to focus on next.</p>
      </header>

      <section className="sr-panel">
        <div className="sr-summary">
          <div className="sr-score">
            <svg viewBox="0 0 120 120" aria-hidden="true">
              <circle cx="60" cy="60" r="49" fill="none" stroke="#e8edf4" strokeWidth="9" />
              <circle
                cx="60"
                cy="60"
                r="49"
                fill="none"
                stroke="#6856c5"
                strokeWidth="9"
                strokeLinecap="round"
                pathLength="100"
                strokeDasharray={`${(data.understanding ?? 0) * 100} 100`}
                transform="rotate(-90 60 60)"
              />
            </svg>
            <div>
              <strong>{percent(data.understanding)}</strong>
              <small>Accuracy</small>
            </div>
          </div>

          <div>
            <h3>Your starting point</h3>
            <p>
              You answered {data.correctAnswers} of {data.totalAnswers} questions correctly.
            </p>
            <p>
              {data.totalAnswers === 0
                ? 'Complete an assessment to discover your learning needs.'
                : incorrect > 0
                  ? 'Review your mistakes and strengthen difficult concepts before moving forward.'
                  : 'You answered every question correctly. Further practice can help verify your mastery.'}
            </p>
            <small>Your assessment is a starting point, not a limit on your ability.</small>
          </div>
        </div>

        <div className="sr-metrics">
          <article className="sr-tone green">
            <CheckCircle2 aria-hidden="true" />
            <strong>{data.correctAnswers}</strong>
            <h4>Correct answers</h4>
            <p>What you got right</p>
          </article>

          <article className="sr-tone red">
            <CircleAlert aria-hidden="true" />
            <strong>{incorrect}</strong>
            <h4>Incorrect answers</h4>
            <p>What needs practice</p>
          </article>

          <article className="sr-tone amber">
            <Lightbulb aria-hidden="true" />
            <strong>{data.matrix.incorrectHigh}</strong>
            <h4>Confident mistakes</h4>
            <p>Ideas to review carefully</p>
          </article>

          <article className="sr-tone blue">
            <Target aria-hidden="true" />
            <strong>{percent(data.confidence)}</strong>
            <h4>Average confidence</h4>
            <p>How sure you felt</p>
          </article>
        </div>
      </section>

      <section className="sr-panel">
        <h3>Where are you struggling?</h3>
        <p>Explore how your confidence compares with your actual answers.</p>

        {data.totalAnswers > 0 && (
          <div className="sr-distribution" aria-hidden="true">
            {categories.map((item) => (
              <span
                key={item.key}
                className={item.tone}
                style={{
                  width: `${(data.matrix[item.key] / data.totalAnswers) * 100}%`,
                }}
              />
            ))}
          </div>
        )}

        <div className="sr-categories">
          {categories.map((item) => (
            <button
              type="button"
              key={item.key}
              className={`sr-tone ${item.tone}`}
              aria-pressed={active === item.key}
              onClick={() => setActive((current) => (current === item.key ? null : item.key))}
            >
              <strong>{data.matrix[item.key]}</strong>
              <h4>{item.title}</h4>
              <p>{item.detail}</p>
              <span>Explore responses</span>
            </button>
          ))}
        </div>

        {active && (
          <div className="sr-evidence" aria-live="polite">
            <h4>{categories.find((item) => item.key === active)?.title}</h4>

            {evidence.length === 0 && <p>No responses in this category.</p>}

            {evidence.map((answer) => (
              <article key={answer.question_id}>
                <h4>
                  {graph.nodes.find((node) => node.id === answer.concept_id)?.label ??
                    answer.concept_id}
                </h4>

                <p>Your answer: {answer.selected_answer}</p>
                <p>Correct answer: {answer.correct_answer}</p>
                <p>{answer.correction}</p>

                <button type="button" onClick={() => onSelect(answer.concept_id)}>
                  Explore concept
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
              </article>
            ))}
          </div>
        )}

        <small>
          High confidence means 80% or above. A confident mistake may indicate a misunderstanding,
          but further assessment is needed to confirm it.
        </small>
      </section>

      <section className="sr-panel">
        <h3>Understanding by concept</h3>
        <p>Select any concept to explore your answers, mistakes and related foundations.</p>

        <div className="sr-concepts">
          {data.concepts.map((concept) => (
            <button
              key={concept.id}
              type="button"
              className="sr-concept"
              aria-pressed={selectedId === concept.id}
              onClick={() => onSelect(concept.id)}
            >
              <div className="sr-concept-heading">
                <h4>{concept.label}</h4>
                <strong>{percent(concept.understanding)}</strong>
              </div>

              <div className="sr-bar">
                <span
                  className={
                    concept.understanding === null
                      ? 'neutral'
                      : concept.understanding < 0.5
                        ? 'red'
                        : concept.understanding < 0.8
                          ? 'amber'
                          : 'green'
                  }
                  style={{
                    width: `${(concept.understanding ?? 0) * 100}%`,
                  }}
                />
              </div>

              <div className="sr-concept-details">
                <span>
                  {concept.correct} of {concept.answered} correct
                </span>
                <span>Confidence: {percent(concept.confidence)}</span>
              </div>

              <span className="sr-concept-action">
                View learning breakdown
                <ArrowRight size={16} aria-hidden="true" />
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="sr-panel">
        <h3>What should you focus on next?</h3>
        <p>Suggested review priorities based on your assessment.</p>

        {data.priorityConcepts.length === 0 && (
          <p>
            No priority review areas were identified. Independent mastery verification is still
            required.
          </p>
        )}

        <div className="sr-priorities">
          {data.priorityConcepts.map((concept, index) => (
            <button key={concept.id} type="button" onClick={() => onSelect(concept.id)}>
              <span className="sr-priority-number">{index + 1}</span>

              <div>
                <h4>{concept.label}</h4>
                <p>
                  {concept.correct} of {concept.answered} correct.
                </p>
                {concept.confidentErrors > 0 && (
                  <p>{concept.confidentErrors} confident mistakes to review.</p>
                )}
                {concept.weakPrerequisites.length > 0 && (
                  <p>{concept.weakPrerequisites.length} foundational concepts need attention.</p>
                )}
              </div>

              <ArrowRight size={18} aria-hidden="true" />
            </button>
          ))}
        </div>
      </section>

      <p className="sr-disclaimer">
        Based on backend assessment evidence. These suggestions are diagnostic review priorities,
        not a verified mastery result or a personalized learning path.
      </p>
    </section>
  )
}
