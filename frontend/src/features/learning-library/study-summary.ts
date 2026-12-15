import { getLessons, resolveCurriculumTopic } from './curriculum'
import { loadStudyState } from './study-storage'

export function getStudySummary(topicId: string) {
  const canonical = resolveCurriculumTopic(topicId)

  if (!canonical) return null

  const lessons = getLessons(canonical)

  if (lessons.length === 0) return null

  const state = loadStudyState(
    canonical,
    lessons.map((lesson) => lesson.concept_id),
  )

  const completed = state.completed.length
  const total = lessons.length

  const started =
    completed > 0 ||
    state.index > 0 ||
    Object.values(state.notes).some((value) => value.trim()) ||
    Object.values(state.responses).some((value) => value.trim()) ||
    Object.values(state.hints).some(Boolean)

  return {
    topicId: canonical,
    completed,
    total,
    started,
    finished: completed === total,
    percentage: Math.round((completed / total) * 100),
    currentConcept: lessons[state.index]?.title ?? lessons[0]!.title,
  }
}
