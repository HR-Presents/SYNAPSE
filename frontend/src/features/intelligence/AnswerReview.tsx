import { useState } from 'react'
import type { MisconceptionReport } from '../../schemas/intelligence'
import type { DiagnosticAssessment } from '../../schemas/diagnostics'
import { getLesson } from '../learning-library/curriculum'

interface Props {
  report: MisconceptionReport
  questions?: DiagnosticAssessment['questions']
  mistakesOnly?: boolean
}

type Filter = 'all' | 'incorrect' | 'correct'

export function AnswerReview({ report, questions = [], mistakesOnly = false }: Props) {
  const [filter, setFilter] = useState<Filter>(mistakesOnly ? 'incorrect' : 'all')

  const correct = report.evidence.filter((answer) => answer.correct).length
  const incorrect = report.evidence.length - correct

  const visible = report.evidence.filter(
    (answer) => filter === 'all' || (filter === 'correct' ? answer.correct : !answer.correct),
  )

  return (
    <section className="answer-review" aria-label="Assessment answer review">
      <header className="review-heading">
        <h2>Review your understanding</h2>
        <p>Examine your responses, correct answers and explanations.</p>
      </header>

      <div className="review-filters" role="group" aria-label="Filter answers">
        {(
          [
            ['all', `All answers (${report.evidence.length})`],
            ['incorrect', `Incorrect (${incorrect})`],
            ['correct', `Correct (${correct})`],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={filter === value}
            onClick={() => setFilter(value)}
          >
            {label}
          </button>
        ))}
      </div>

      {visible.length === 0 && <p role="status">No responses match this filter.</p>}

      <div className="review-list">
        {visible.map((answer) => (
          <article className="review-card" key={answer.question_id}>
            <header>
              <div>
                <p className="review-label">RESPONSE {report.evidence.indexOf(answer) + 1}</p>
                <h3>{getLesson(answer.concept_id)?.title ?? answer.concept_id}</h3>
              </div>

              <span className={answer.correct ? 'review-correct' : 'review-incorrect'}>
                {answer.correct ? 'Correct' : 'Incorrect'}
              </span>
            </header>

            {questions.find((question) => question.id === answer.question_id) && (
              <p className="review-question">
                {questions.find((question) => question.id === answer.question_id)?.prompt}
              </p>
            )}

            <div className="review-answer-grid">
              <div className={answer.correct ? 'answer-good' : 'answer-wrong'}>
                <span>Your answer</span>
                <strong>{answer.selected_answer}</strong>
              </div>

              <div className="answer-good">
                <span>Correct answer</span>
                <strong>{answer.correct_answer}</strong>
              </div>
            </div>

            <div className="review-explanation">
              <h4>Explanation</h4>
              <p>{answer.correction || 'No additional explanation was supplied.'}</p>
            </div>

            <footer>
              <span>Confidence: {Math.round(answer.confidence * 100)}%</span>
              <span>{answer.classification.replaceAll('_', ' ')}</span>
            </footer>
          </article>
        ))}
      </div>
    </section>
  )
}
