import { z } from 'zod'
import snapshot from './data/curriculum.json'

export const CurriculumTopicSchema = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)

export const LessonSchema = z.object({
  concept_id: z.string().min(1),
  topic_id: CurriculumTopicSchema,
  title: z.string().min(1),
  explanation: z.string().min(20),
  key_points: z.array(z.string().min(1)).min(2).max(5),
  example: z.string().min(10),
  practice_question: z.string().min(10),
  hint: z.string().min(5),
})

export const CurriculumSchema = z
  .object({
    source_commit: z.string().regex(/^[a-f0-9]{40}$/),
    source: z.string().min(1),
    lessons: z.array(LessonSchema).min(1),
  })
  .superRefine((data, context) => {
    const ids = new Set<string>()

    data.lessons.forEach((lesson, index) => {
      if (ids.has(lesson.concept_id)) {
        context.addIssue({
          code: 'custom',
          message: 'Duplicate concept identifier',
          path: ['lessons', index, 'concept_id'],
        })
      }

      ids.add(lesson.concept_id)

      const knownPrefixes: Record<string, string> = {
        'linux-fundamentals': 'linux.',
        'networking-fundamentals': 'net.',
      }

      const prefix = Object.hasOwn(knownPrefixes, lesson.topic_id)
        ? knownPrefixes[lesson.topic_id]
        : undefined

      if (prefix && !lesson.concept_id.startsWith(prefix)) {
        context.addIssue({
          code: 'custom',
          message: 'Concept does not belong to its topic',
          path: ['lessons', index, 'topic_id'],
        })
      }
    })
  })

export type Lesson = z.infer<typeof LessonSchema>
export type CurriculumTopic = z.infer<typeof CurriculumTopicSchema>

export const curriculum = CurriculumSchema.parse(snapshot)

export function getLessons(topicId: CurriculumTopic): Lesson[] {
  return curriculum.lessons.filter((lesson) => lesson.topic_id === topicId)
}

export function getLesson(conceptId: string): Lesson | undefined {
  return curriculum.lessons.find((lesson) => lesson.concept_id === conceptId)
}

export function resolveCurriculumTopic(topicId: string): CurriculumTopic | undefined {
  const aliases: Record<string, string> = {
    linux: 'linux-fundamentals',
    networking: 'networking-fundamentals',
    cicd: 'ci-cd',
  }

  const canonicalId = Object.hasOwn(aliases, topicId) ? aliases[topicId]! : topicId

  return getLessons(canonicalId).length > 0 ? canonicalId : undefined
}

export function hasCurriculum(topicId: string): boolean {
  return resolveCurriculumTopic(topicId) !== undefined
}

export function getAvailableCurriculumTopics(): string[] {
  return [...new Set(curriculum.lessons.map((lesson) => lesson.topic_id))]
}

export function getCurriculumTitle(topicId: string): string {
  if (topicId === 'ci-cd' || topicId === 'cicd') return 'CI/CD'
  return topicId
    .split('-')
    .map((part, index) => (index === 0 ? part.charAt(0).toUpperCase() + part.slice(1) : part))
    .join(' ')
}
