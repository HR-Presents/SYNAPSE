import { ConceptDiagram } from './ConceptDiagram'
import { loadStudyState, saveStudyState } from './study-storage'

import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Lightbulb,
  NotebookPen,
} from 'lucide-react'
import { curriculum, getLessons, getCurriculumTitle, type CurriculumTopic } from './curriculum'
import './lesson-reader.css'

// Preserve the authored prose; only add reading breaks to longer passages.
function ReadingParagraphs({ text }: { text: string }) {
  const sentences = text.split(/(?<=[.!?])(?=\s+[A-Z])/)
  // Keep equations, abbreviations and all original words intact.
  const paragraphs: string[] = []
  if (text.length <= 360) paragraphs.push(text)
  else {
    let current = ''
    for (const sentence of sentences) {
      current += sentence
      if (current.length >= 240) {
        paragraphs.push(current.trim())
        current = ''
      }
    }
    if (current.trim()) paragraphs.push(current.trim())
  }
  return (
    <div className="lesson-prose">
      {paragraphs.map((paragraph, index) => (
        <p className="lesson-introduction" key={index}>
          {paragraph}
        </p>
      ))}
    </div>
  )
}

function WorkedExamples({ text }: { text: string }) {
  const parts = text.split(/(?=Worked example \d+:)/)
  if (parts.length < 2) return <p>{text}</p>
  return (
    <div>
      {parts
        .filter((part) => part.trim())
        .map((part, index) => {
          const match = part.match(/^(Worked example \d+):\s*([\s\S]*)/)
          return match ? (
            <section className="worked-example" key={index}>
              <h4>{match[1]}</h4>
              <ReadingParagraphs text={match[2] ?? ''} />
            </section>
          ) : (
            <p key={index}>{part}</p>
          )
        })}
    </div>
  )
}

interface LessonReaderProps {
  topicId: CurriculumTopic
  onExit: () => void
  onAssessment: () => void
  initialConceptId?: string
  onSaveStatus?: (saved: boolean) => void
}

export function LessonReader({
  topicId,
  onExit,
  onAssessment,
  initialConceptId,
  onSaveStatus,
}: LessonReaderProps) {
  const lessons = getLessons(topicId)

  const [initialStudy] = useState(() =>
    loadStudyState(
      topicId,
      lessons.map((lesson) => lesson.concept_id),
    ),
  )
  const [index, setIndex] = useState(() => {
    const requestedIndex = lessons.findIndex((lesson) => lesson.concept_id === initialConceptId)
    return requestedIndex >= 0 ? requestedIndex : initialStudy.index
  })
  const [completed, setCompleted] = useState<string[]>(initialStudy.completed)
  const [notes, setNotes] = useState<Record<string, string>>(initialStudy.notes)
  const [responses, setResponses] = useState<Record<string, string>>(initialStudy.responses)
  const [hints, setHints] = useState<Record<string, boolean>>(initialStudy.hints)

  const [storageAvailable, setStorageAvailable] = useState(true)

  useEffect(() => {
    const saved = saveStudyState(topicId, {
      version: 1,
      index,
      completed,
      notes,
      responses,
      hints,
    })

    let active = true

    queueMicrotask(() => {
      if (active) {
        setStorageAvailable(saved)
        onSaveStatus?.(saved)
      }
    })

    return () => {
      active = false
    }
  }, [topicId, index, completed, notes, responses, hints, onSaveStatus])

  const headingRef = useRef<HTMLHeadingElement>(null)

  const lesson = lessons[index]

  useEffect(() => {
    headingRef.current?.focus()
  }, [index])

  const title = getCurriculumTitle(topicId)

  if (!lesson) {
    return (
      <section className="lesson-workspace">
        <h2>No lessons available</h2>
        <button className="lesson-secondary" onClick={onExit}>
          Return to workspace
        </button>
      </section>
    )
  }

  const isCompleted = completed.includes(lesson.concept_id)
  const progress = Math.round((completed.length / lessons.length) * 100)

  const allCompleted = completed.length === lessons.length

  function completeLesson() {
    if (!lesson) return

    setCompleted((previous) =>
      previous.includes(lesson.concept_id) ? previous : [...previous, lesson.concept_id],
    )
  }

  return (
    <section className="lesson-workspace" aria-label="Learning workspace">
      <p className="study-storage-status" aria-live="polite">
        {storageAvailable
          ? 'Study progress is saved on this device.'
          : 'Local storage is unavailable. Progress may be lost when you leave.'}
      </p>
      <header className="lesson-header">
        <button className="lesson-back" onClick={onExit}>
          <ArrowLeft size={17} aria-hidden="true" />
          Return to workspace
        </button>

        <div className="lesson-header-content">
          <div>
            <h1>{title}</h1>
            <p>
              Explore concepts at your own pace and build a foundation for deeper understanding.
            </p>
          </div>

          <button className="lesson-primary" onClick={onAssessment}>
            Check my understanding
            <ArrowRight size={17} aria-hidden="true" />
          </button>
        </div>
      </header>

      <div className="lesson-layout">
        <aside className="lesson-sidebar">
          <div className="lesson-sidebar-heading">
            <BookOpen size={20} aria-hidden="true" />
            <h2>Course content</h2>
          </div>

          <div className="lesson-progress">
            <div className="lesson-progress-label">
              <span>Study progress</span>
              <strong>{progress}%</strong>
            </div>

            <progress value={completed.length} max={lessons.length} aria-label="Study progress" />

            <p>
              {completed.length} of {lessons.length} lessons completed
            </p>
          </div>

          <label className="lesson-mobile-picker">
            Current lesson
            <select value={index} onChange={(event) => setIndex(Number(event.target.value))}>
              {lessons.map((item, position) => (
                <option key={item.concept_id} value={position}>
                  {position + 1}. {item.title}
                </option>
              ))}
            </select>
          </label>
          <nav aria-label="Course lessons">
            {lessons.map((item, position) => (
              <button
                key={item.concept_id}
                className={'lesson-nav-item' + (position === index ? ' is-current' : '')}
                aria-current={position === index ? 'step' : undefined}
                onClick={() => setIndex(position)}
              >
                <span className="lesson-nav-number">{String(position + 1).padStart(2, '0')}</span>

                <span>{item.title}</span>

                {completed.includes(item.concept_id) ? (
                  <CheckCircle2 size={17} aria-label="Completed" />
                ) : (
                  <ChevronRight size={16} aria-hidden="true" />
                )}
              </button>
            ))}
          </nav>

          <div className="lesson-sidebar-note">
            Study progress records completed lessons. Mastery is measured separately through
            assessment.
          </div>
        </aside>

        <article className="lesson-content">
          <div className="lesson-concept-heading">
            <span className="lesson-eyebrow">
              CONCEPT {String(index + 1).padStart(2, '0')}
              {' / '}
              {String(lessons.length).padStart(2, '0')}
            </span>

            <h2 ref={headingRef} tabIndex={-1}>
              {lesson.title}
            </h2>

            <ReadingParagraphs text={lesson.explanation} />
          </div>

          <ConceptDiagram conceptId={lesson.concept_id} />

          <section className="lesson-points">
            <h3>What you need to understand</h3>

            {lesson.key_points.map((point, position) => (
              <div className="lesson-point" key={point}>
                <span>{position + 1}</span>
                <p>{point}</p>
              </div>
            ))}
          </section>

          <section className="lesson-example">
            <h3>Practical example</h3>
            <WorkedExamples text={lesson.example} />
          </section>

          <section className="lesson-practice">
            <div className="lesson-section-heading">
              <Lightbulb size={22} aria-hidden="true" />
              <h3>Think it through</h3>
            </div>

            <p>{lesson.practice_question}</p>

            <label htmlFor="lesson-response">Explain in your own words</label>

            <textarea
              id="lesson-response"
              rows={4}
              value={responses[lesson.concept_id] ?? ''}
              placeholder="Write your understanding here..."
              onChange={(event) =>
                setResponses((previous) => ({
                  ...previous,
                  [lesson.concept_id]: event.target.value,
                }))
              }
            />

            <button
              className="lesson-hint-button"
              aria-expanded={hints[lesson.concept_id] ?? false}
              aria-controls="lesson-hint"
              onClick={() =>
                setHints((previous) => ({
                  ...previous,
                  [lesson.concept_id]: !previous[lesson.concept_id],
                }))
              }
            >
              {hints[lesson.concept_id] ? 'Hide hint' : 'Reveal a hint'}
            </button>

            <div id="lesson-hint" className="lesson-hint" hidden={!hints[lesson.concept_id]}>
              {lesson.hint}
            </div>

            <small>This is a reflection exercise. Your response is not automatically graded.</small>
          </section>

          <section className="lesson-notes">
            <div className="lesson-section-heading">
              <NotebookPen size={21} aria-hidden="true" />
              <h3>My learning notes</h3>
            </div>

            <label htmlFor="lesson-notes">Personal notes for this concept</label>

            <textarea
              id="lesson-notes"
              rows={3}
              placeholder="Capture what you learned..."
              value={notes[lesson.concept_id] ?? ''}
              onChange={(event) =>
                setNotes((previous) => ({
                  ...previous,
                  [lesson.concept_id]: event.target.value,
                }))
              }
            />

            <small>
              Notes and study progress are saved locally when browser storage is available.
            </small>
          </section>

          <footer className="lesson-actions">
            <button
              className="lesson-secondary"
              disabled={index === 0}
              onClick={() => setIndex(index - 1)}
            >
              <ArrowLeft size={16} aria-hidden="true" />
              Previous
            </button>

            <button className="lesson-secondary" disabled={isCompleted} onClick={completeLesson}>
              <CheckCircle2 size={17} aria-hidden="true" />
              {isCompleted ? 'Lesson completed' : 'Mark as completed'}
            </button>

            {index < lessons.length - 1 ? (
              <button className="lesson-primary" onClick={() => setIndex(index + 1)}>
                Next concept
                <ArrowRight size={17} aria-hidden="true" />
              </button>
            ) : (
              <button className="lesson-primary" onClick={onAssessment}>
                Start assessment
                <ArrowRight size={17} aria-hidden="true" />
              </button>
            )}
          </footer>

          {allCompleted && (
            <div className="lesson-completion" role="status">
              <CheckCircle2 size={24} aria-hidden="true" />
              <div>
                <strong>All lessons completed.</strong>
                <p>Take an assessment to discover how well you understand these concepts.</p>
              </div>
            </div>
          )}

          <p className="lesson-source">
            Curriculum revision: {curriculum.source_commit.slice(0, 7)}
          </p>
        </article>
      </div>
    </section>
  )
}
