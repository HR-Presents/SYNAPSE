import { ArrowRight, BookOpen, CheckCircle2, CircleAlert, Lightbulb, Network } from 'lucide-react'

import type { MisconceptionReport, ValidatedKnowledgeGraph } from '../../schemas/intelligence'

import type { DiagnosticAssessment } from '../../schemas/diagnostics'
import { getLesson } from '../learning-library/curriculum'

import { getPrerequisites, getDependents } from './graph-layout'

import './ConceptInspector.css'

interface Props {
  graph: ValidatedKnowledgeGraph
  report: MisconceptionReport
  selectedId: string | null
  onSelect: (id: string) => void
  questions?: DiagnosticAssessment['questions']
  onStudyConcept?: (id: string) => void
}

export function ConceptInspector({
  graph,
  report,
  selectedId,
  onSelect,
  questions = [],
  onStudyConcept,
}: Props) {
  const concept = graph.nodes.find((node) => node.id === selectedId)

  if (!concept) {
    return (
      <aside className="concept-breakdown cb-empty" aria-label="Concept intelligence">
        <Network size={32} aria-hidden="true" />
        <h2>Explore a concept</h2>
        <p>
          Select any concept on your knowledge map to understand your answers, mistakes and learning
          needs.
        </p>
      </aside>
    )
  }

  const evidence = report.evidence.filter((answer) => answer.concept_id === concept.id)

  const correct = evidence.filter((answer) => answer.correct).length

  const incorrect = evidence.length - correct

  const confidentErrors = evidence.filter(
    (answer) => !answer.correct && answer.confidence >= 0.8,
  ).length

  const accuracy = evidence.length ? Math.round((correct / evidence.length) * 100) : null

  const confidence = evidence.length
    ? Math.round(
        (evidence.reduce((sum, answer) => sum + answer.confidence, 0) / evidence.length) * 100,
      )
    : null

  const insight = report.concepts.find((item) => item.concept_id === concept.id)

  const weakIds = new Set(insight?.weak_prerequisites ?? [])

  const prerequisites = getPrerequisites(graph, concept.id, false)

  const dependents = getDependents(graph, concept.id, false)

  const foundations = graph.nodes.filter(
    (node) => prerequisites.has(node.id) || weakIds.has(node.id),
  )

  const related = graph.nodes.filter((node) => dependents.has(node.id))

  const findings = report.findings.filter((finding) => finding.concept_ids.includes(concept.id))

  const tone =
    accuracy === null ? 'neutral' : accuracy < 50 ? 'red' : accuracy < 80 ? 'amber' : 'green'

  const lesson = getLesson(concept.id)
  const corrections = [
    ...new Set(
      evidence
        .filter((answer) => !answer.correct)
        .map((answer) => answer.correction)
        .filter(Boolean),
    ),
  ]

  return (
    <aside className="concept-breakdown" aria-label="Concept intelligence">
      <header className="cb-header">
        <span>Selected concept</span>
        <h2>{concept.label}</h2>
        {onStudyConcept && lesson && (
          <button
            type="button"
            className="primary-button cb-study"
            onClick={() => onStudyConcept(concept.id)}
          >
            Start learning <ArrowRight size={16} />
          </button>
        )}
      </header>

      <section className="cb-panel cb-learning-first">
        <h3>{incorrect > 0 ? 'What to focus on' : 'Your next step'}</h3>
        <p>
          {evidence.length === 0
            ? 'Explore the lesson to build your understanding.'
            : incorrect > 0
              ? 'Review these ideas, then practise them in the lesson.'
              : 'Your answers were correct. Practise to confirm your understanding.'}
        </p>
        {corrections.length > 0 && (
          <ul>
            {corrections.map((correction) => (
              <li key={correction}>{correction}</li>
            ))}
          </ul>
        )}
        <p className="cb-source">
          {evidence.length
            ? `${correct} of ${evidence.length} diagnostic answers correct`
            : 'Not assessed yet'}
        </p>
      </section>

      <details className="cb-panel cb-disclosure">
        <summary>Assessment details</summary>

        <div className="cb-summary">
          <div>
            <span>Assessment accuracy</span>
            <strong className={`cb-score ${tone}`}>
              {accuracy === null ? 'Not assessed' : `${accuracy}%`}
            </strong>
          </div>

          <div>
            <span>Correct answers</span>
            <strong>
              {correct} of {evidence.length}
            </strong>
          </div>

          <div>
            <span>Average confidence</span>
            <strong>{confidence === null ? 'Not assessed' : `${confidence}%`}</strong>
          </div>
        </div>

        {accuracy !== null && (
          <progress
            className="cb-progress"
            aria-label="Concept assessment accuracy"
            value={accuracy}
            max={100}
          />
        )}

        <div className={`cb-advice ${tone}`}>
          <Lightbulb size={22} aria-hidden="true" />

          <div>
            <h4>
              {accuracy === null
                ? 'Not assessed yet'
                : incorrect === 0
                  ? 'A promising starting point'
                  : 'Recommended for review'}
            </h4>

            <p>
              {accuracy === null
                ? 'There is no assessment evidence for this concept yet.'
                : incorrect === 0
                  ? 'All your assessed answers were correct. Further practice can help verify your mastery.'
                  : `You answered ${incorrect} of ${evidence.length} questions incorrectly. Review their explanations to strengthen your understanding.`}
            </p>

            {confidentErrors > 0 && (
              <p>
                You were highly confident in {confidentErrors} incorrect{' '}
                {confidentErrors === 1 ? 'answer' : 'answers'}. Review these carefully.
              </p>
            )}
          </div>
        </div>
      </details>

      <details className="cb-panel cb-disclosure">
        <summary>Review my answers ({evidence.length})</summary>
        <p>Open a response to compare your answer with the correct answer and its explanation.</p>

        {evidence.length === 0 && <p>No assessed responses are available.</p>}

        {evidence.map((answer, index) => (
          <details
            key={answer.question_id}
            className={`cb-answer ${answer.correct ? 'green' : 'red'}`}
          >
            <summary>
              {answer.correct ? (
                <CheckCircle2 size={19} aria-hidden="true" />
              ) : (
                <CircleAlert size={19} aria-hidden="true" />
              )}

              <strong>
                {questions.find((question) => question.id === answer.question_id)?.prompt ??
                  `Response ${index + 1}`}
              </strong>

              <span>{answer.correct ? 'Correct' : 'Incorrect'}</span>
            </summary>

            <div className="cb-answer-content">
              <div className="cb-answer-grid">
                <div className={`cb-answer-value ${answer.correct ? 'green' : 'red'}`}>
                  <span>Your answer</span>
                  <strong>{answer.selected_answer}</strong>
                </div>

                <div className="cb-answer-value green">
                  <span>Correct answer</span>
                  <strong>{answer.correct_answer}</strong>
                </div>
              </div>

              <div className="cb-explanation">
                <h4>Why is this the correct answer?</h4>
                <p>{answer.correction}</p>
              </div>

              <small>Your confidence: {Math.round(answer.confidence * 100)}%</small>
            </div>
          </details>
        ))}
      </details>

      {findings.length > 0 && (
        <details className="cb-panel cb-disclosure">
          <summary>Possible misunderstandings ({findings.length})</summary>
          <p>
            These patterns were identified in your answers. Further assessment is needed to confirm
            them.
          </p>

          {findings.map((finding) => (
            <article key={finding.code} className="cb-finding">
              <h4>{finding.label}</h4>
              <p>Related responses: {finding.evidence_count}</p>

              <ul>
                {Array.from(new Set(finding.corrections)).map((correction) => (
                  <li key={correction}>{correction}</li>
                ))}
              </ul>
            </article>
          ))}
        </details>
      )}

      {foundations.length > 0 && (
        <section className="cb-panel">
          <h3>Learn these first</h3>
          <p>These concepts support your understanding of {concept.label}.</p>

          <div className="cb-relations">
            {foundations.map((node) => (
              <button key={node.id} type="button" onClick={() => onSelect(node.id)}>
                <BookOpen size={21} aria-hidden="true" />

                <div>
                  <strong>{node.label}</strong>
                  <span>
                    {weakIds.has(node.id) ? 'Recommended for review' : 'Foundational concept'}
                  </span>
                </div>

                <ArrowRight size={18} aria-hidden="true" />
              </button>
            ))}
          </div>
        </section>
      )}

      {related.length > 0 && (
        <section className="cb-panel">
          <h3>Connected concepts</h3>
          <p>
            These concepts depend directly on
            {` ${concept.label}.`}
          </p>

          <div className="cb-relations">
            {related.map((node) => (
              <button key={node.id} type="button" onClick={() => onSelect(node.id)}>
                <Network size={21} aria-hidden="true" />

                <div>
                  <strong>{node.label}</strong>
                  <span>Related learning concept</span>
                </div>

                <ArrowRight size={18} aria-hidden="true" />
              </button>
            ))}
          </div>
        </section>
      )}
    </aside>
  )
}
