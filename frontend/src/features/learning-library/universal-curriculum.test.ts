import { describe, expect, it } from 'vitest'
import {
  curriculum,
  CurriculumSchema,
  CurriculumTopicSchema,
  getAvailableCurriculumTopics,
  getCurriculumTitle,
  getLessons,
  hasCurriculum,
  resolveCurriculumTopic,
} from './curriculum'

describe('Universal curriculum architecture', () => {
  it.each([
    'programming',
    'data-structures',
    'algorithms',
    'algebra',
    'geometry',
    'statistics',
    'physics',
    'chemistry',
    'biology',
    'ai-fundamentals',
    'machine-learning',
    'security-fundamentals',
    'network-security',
    'cloud-computing',
    'docker',
    'cicd',
    'economics',
    'business-fundamentals',
  ])('accepts extensible subject identifier %s', (id) => {
    expect(CurriculumTopicSchema.safeParse(id).success).toBe(true)
  })

  it.each(['', '../physics', 'Invalid Subject', 'a--b'])(
    'rejects invalid subject identifier %s',
    (id) => {
      expect(CurriculumTopicSchema.safeParse(id).success).toBe(false)
    },
  )

  it('accepts a structurally valid new subject lesson', () => {
    const result = CurriculumSchema.safeParse({
      ...curriculum,
      lessons: [
        {
          concept_id: 'algebra.variables',
          topic_id: 'algebra',
          title: 'Variables',
          explanation: 'A variable is a symbol representing an unknown or changing value.',
          key_points: ['Variables represent values.', 'Expressions can contain variables.'],
          example: 'In x + 2 = 5, the value of x is 3.',
          practice_question: 'What does x represent in an equation?',
          hint: 'Think about an unknown value.',
        },
      ],
    })

    expect(result.success).toBe(true)
  })

  it('does not activate subjects without actual lessons', () => {
    expect(hasCurriculum('unsupported-subject')).toBe(false)
    expect(resolveCurriculumTopic('unsupported-subject')).toBeUndefined()
  })

  it('preserves existing Linux curriculum routing', () => {
    expect(resolveCurriculumTopic('linux')).toBe('linux-fundamentals')
    expect(hasCurriculum('linux')).toBe(true)
  })

  it('preserves existing networking curriculum routing', () => {
    expect(resolveCurriculumTopic('networking')).toBe('networking-fundamentals')
  })

  it('derives available subjects from actual lessons', () => {
    expect(getAvailableCurriculumTopics()).toHaveLength(20)

    for (const topicId of getAvailableCurriculumTopics()) {
      expect(getLessons(topicId)).toHaveLength(8)
    }
  })

  it('returns no lessons for an unavailable subject', () => {
    expect(getLessons('unsupported-subject')).toEqual([])
  })

  it('generates subject headings dynamically', () => {
    expect(getCurriculumTitle('linux-fundamentals')).toBe('Linux fundamentals')
    expect(getCurriculumTitle('machine-learning')).toBe('Machine learning')
    expect(getCurriculumTitle('physics')).toBe('Physics')
  })
})
