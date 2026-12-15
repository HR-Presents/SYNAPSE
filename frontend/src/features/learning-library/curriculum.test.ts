import { describe, expect, it } from 'vitest'
import {
  curriculum,
  CurriculumSchema,
  getLesson,
  getLessons,
  resolveCurriculumTopic,
} from './curriculum'

describe('Learning curriculum', () => {
  it('contains all sixteen imported lessons', () => {
    expect(curriculum.lessons).toHaveLength(16)
  })

  it('contains eight Linux lessons', () => {
    expect(getLessons('linux-fundamentals')).toHaveLength(8)
  })

  it('contains eight networking lessons', () => {
    expect(getLessons('networking-fundamentals')).toHaveLength(8)
  })

  it('retrieves a lesson using its backend concept ID', () => {
    expect(getLesson('linux.os')?.title).toBe('Operating System Basics')
  })

  it('returns undefined for an unknown concept', () => {
    expect(getLesson('unknown')).toBeUndefined()
  })

  it('maps the existing frontend topic identifiers', () => {
    expect(resolveCurriculumTopic('linux')).toBe('linux-fundamentals')

    expect(resolveCurriculumTopic('networking')).toBe('networking-fundamentals')
  })

  it('rejects an unsupported topic', () => {
    expect(resolveCurriculumTopic('unknown')).toBeUndefined()
  })

  it('rejects duplicate concepts', () => {
    const lesson = curriculum.lessons[0]!

    expect(
      CurriculumSchema.safeParse({
        ...curriculum,
        lessons: [lesson, lesson],
      }).success,
    ).toBe(false)
  })

  it('rejects concepts assigned to the wrong topic', () => {
    expect(
      CurriculumSchema.safeParse({
        ...curriculum,
        lessons: [
          {
            ...curriculum.lessons[0]!,
            topic_id: 'networking-fundamentals',
          },
        ],
      }).success,
    ).toBe(false)
  })

  it('provides educational content for every lesson', () => {
    for (const lesson of curriculum.lessons) {
      expect(lesson.explanation.length).toBeGreaterThan(20)
      expect(lesson.key_points.length).toBeGreaterThanOrEqual(2)
      expect(lesson.example).toBeTruthy()
      expect(lesson.practice_question).toBeTruthy()
      expect(lesson.hint).toBeTruthy()
    }
  })
})
