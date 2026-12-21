import { z } from 'zod'

const StudyStateSchema = z.object({
  version: z.literal(1),
  index: z.number().int().nonnegative(),
  completed: z.array(z.string()),
  notes: z.record(z.string(), z.string()),
  responses: z.record(z.string(), z.string()),
  hints: z.record(z.string(), z.boolean()),
})

export type StudyState = z.infer<typeof StudyStateSchema>

export function emptyStudyState(): StudyState {
  return {
    version: 1,
    index: 0,
    completed: [],
    notes: {},
    responses: {},
    hints: {},
  }
}

function storageKey(topicId: string): string {
  return `synapse:study:v1:${topicId}`
}

export function loadStudyState(topicId: string, conceptIds: string[]): StudyState {
  try {
    const raw = localStorage.getItem(storageKey(topicId))

    if (!raw) {
      return emptyStudyState()
    }

    const result = StudyStateSchema.safeParse(JSON.parse(raw))

    if (!result.success) {
      return emptyStudyState()
    }

    const state = result.data
    const allowed = new Set(conceptIds)

    return {
      ...state,
      index: Math.min(state.index, Math.max(0, conceptIds.length - 1)),
      completed: [...new Set(state.completed.filter((id) => allowed.has(id)))],
      notes: Object.fromEntries(Object.entries(state.notes).filter(([id]) => allowed.has(id))),
      responses: Object.fromEntries(
        Object.entries(state.responses).filter(([id]) => allowed.has(id)),
      ),
      hints: Object.fromEntries(Object.entries(state.hints).filter(([id]) => allowed.has(id))),
    }
  } catch {
    return emptyStudyState()
  }
}

export function saveStudyState(topicId: string, state: StudyState): boolean {
  try {
    localStorage.setItem(storageKey(topicId), JSON.stringify(StudyStateSchema.parse(state)))

    return true
  } catch {
    return false
  }
}

export function resetStudyState(topicId: string): boolean {
  try {
    localStorage.removeItem(storageKey(topicId))
    return true
  } catch {
    return false
  }
}
