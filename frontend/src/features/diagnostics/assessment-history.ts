import { z } from 'zod'
import { AssessmentDraftSchema } from './assessment-storage'
import { DiagnosticResultSchema } from '../../schemas/diagnostics'

export const ArchivedAssessmentSchema = z
  .object({
    version: z.literal(1),
    completedAt: z.iso.datetime(),
    draft: AssessmentDraftSchema,
    result: DiagnosticResultSchema,
  })
  .superRefine((record, context) => {
    const { draft, result } = record
    const assessment = draft.assessment

    if (
      draft.phase !== 'completed' ||
      !result.completed ||
      result.session_id !== assessment.session_id ||
      result.answered !== assessment.total_questions ||
      result.total_questions !== assessment.total_questions ||
      Math.abs(result.score - result.correct / result.total_questions) > 0.0001
    ) {
      context.addIssue({
        code: 'custom',
        message: 'Assessment archive verification failed.',
      })
    }
  })

export type ArchivedAssessment = z.infer<typeof ArchivedAssessmentSchema>

const HistorySchema = z.array(ArchivedAssessmentSchema)

export type HistoryResult =
  | { status: 'ready'; attempts: ArchivedAssessment[] }
  | { status: 'invalid' }
  | { status: 'unavailable' }

export function assessmentHistoryKey(topicId: string) {
  return `synapse:assessment-history:v1:${encodeURIComponent(topicId)}`
}

export function loadAssessmentHistory(topicId: string): HistoryResult {
  let raw: string | null

  try {
    raw = localStorage.getItem(assessmentHistoryKey(topicId))
  } catch {
    return { status: 'unavailable' }
  }

  if (raw === null) {
    return { status: 'ready', attempts: [] }
  }

  try {
    const parsed = HistorySchema.safeParse(JSON.parse(raw))

    if (!parsed.success) {
      return { status: 'invalid' }
    }

    const attempts = parsed.data

    const ids = new Set(attempts.map((attempt) => attempt.result.session_id))

    if (
      ids.size !== attempts.length ||
      attempts.some((attempt) => attempt.draft.topicId !== topicId)
    ) {
      return { status: 'invalid' }
    }

    return {
      status: 'ready',
      attempts: [...attempts].sort(
        (a, b) =>
          a.completedAt.localeCompare(b.completedAt) ||
          a.result.session_id.localeCompare(b.result.session_id),
      ),
    }
  } catch {
    return { status: 'invalid' }
  }
}

export function archiveAssessment(record: ArchivedAssessment): boolean {
  const parsed = ArchivedAssessmentSchema.safeParse(record)

  if (!parsed.success) return false

  const attempt = parsed.data
  const topicId = attempt.draft.topicId
  const history = loadAssessmentHistory(topicId)

  if (history.status !== 'ready') return false

  const existing = history.attempts.find(
    (item) => item.result.session_id === attempt.result.session_id,
  )

  if (existing) {
    return (
      JSON.stringify(existing.draft) === JSON.stringify(attempt.draft) &&
      JSON.stringify(existing.result) === JSON.stringify(attempt.result)
    )
  }

  try {
    localStorage.setItem(
      assessmentHistoryKey(topicId),
      JSON.stringify([...history.attempts, attempt]),
    )

    return true
  } catch {
    return false
  }
}

export function summarizeAssessmentHistory(attempts: ArchivedAssessment[]) {
  const ordered = [...attempts].sort(
    (a, b) =>
      a.completedAt.localeCompare(b.completedAt) ||
      a.result.session_id.localeCompare(b.result.session_id),
  )

  const first = ordered[0]
  const latest = ordered[ordered.length - 1]

  if (!first || !latest) return null

  return {
    attemptCount: ordered.length,
    firstScore: first.result.score,
    latestScore: latest.result.score,
    bestScore: Math.max(...ordered.map((attempt) => attempt.result.score)),
    improvementPercentagePoints: (latest.result.score - first.result.score) * 100,
  }
}

export function compareConceptProgress(first: ArchivedAssessment, latest: ArchivedAssessment) {
  if (first.draft.topicId !== latest.draft.topicId) {
    return []
  }

  const baseline = new Map(first.result.concepts.map((concept) => [concept.concept_id, concept]))

  return latest.result.concepts.flatMap((concept) => {
    const previous = baseline.get(concept.concept_id)

    if (!previous || previous.answered === 0 || concept.answered === 0) {
      return []
    }

    return [
      {
        conceptId: concept.concept_id,
        firstScore: previous.score,
        latestScore: concept.score,
        improvementPercentagePoints: (concept.score - previous.score) * 100,
      },
    ]
  })
}
