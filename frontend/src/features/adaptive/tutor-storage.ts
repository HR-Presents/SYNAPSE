import { tutorSchema } from '../../services/api/learning-engine'
import type { z } from 'zod'

type Explanation = z.infer<typeof tutorSchema>

function storageKey(sessionId: string, conceptId: string) {
  return `synapse:tutor:v1:${encodeURIComponent(sessionId)}:${encodeURIComponent(conceptId)}`
}

export function loadTutorExplanation(sessionId: string, conceptId: string): Explanation | null {
  try {
    const raw = localStorage.getItem(storageKey(sessionId, conceptId))

    if (!raw) return null

    const parsed = tutorSchema.safeParse(JSON.parse(raw))

    if (!parsed.success) return null

    if (parsed.data.session_id !== sessionId || parsed.data.concept_id !== conceptId) {
      return null
    }

    return parsed.data
  } catch {
    return null
  }
}

export function saveTutorExplanation(
  sessionId: string,
  conceptId: string,
  explanation: Explanation,
): boolean {
  try {
    const validated = tutorSchema.parse(explanation)

    if (validated.session_id !== sessionId || validated.concept_id !== conceptId) {
      return false
    }

    localStorage.setItem(storageKey(sessionId, conceptId), JSON.stringify(validated))

    return true
  } catch {
    return false
  }
}
