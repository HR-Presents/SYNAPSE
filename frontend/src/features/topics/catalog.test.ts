import { describe, expect, it } from 'vitest'
import { subjects, domains } from './catalog'
import { curriculum, getLessons, resolveCurriculumTopic } from '../learning-library/curriculum'

describe('Complete subject library', () => {
  it('provides eight educational domains', () => {
    expect(domains).toHaveLength(8)
  })

  it('provides twenty available subjects', () => {
    expect(subjects).toHaveLength(20)
    expect(subjects.every((subject) => subject.status === 'available')).toBe(true)
  })

  it.each(subjects)('provides eight lessons for $title', (subject) => {
    const topicId = resolveCurriculumTopic(subject.id)

    expect(topicId).toBeDefined()
    expect(subject.curriculumId).toBe(topicId)
    expect(getLessons(topicId!)).toHaveLength(8)
  })

  it('resolves CI/CD to its canonical backend identifier', () => {
    expect(resolveCurriculumTopic('cicd')).toBe('ci-cd')
    expect(resolveCurriculumTopic('ci-cd')).toBe('ci-cd')
  })

  it('rejects inherited object properties as subject identifiers', () => {
    expect(resolveCurriculumTopic('constructor')).toBeUndefined()
    expect(resolveCurriculumTopic('__proto__')).toBeUndefined()
  })

  it('contains 160 unique concepts', () => {
    expect(new Set(curriculum.lessons.map((lesson) => lesson.concept_id)).size).toBe(160)
  })

  it('contains no empty educational explanations', () => {
    for (const lesson of curriculum.lessons) {
      expect(lesson.explanation.trim().length).toBeGreaterThanOrEqual(20)
      expect(lesson.key_points.length).toBeGreaterThanOrEqual(2)
      expect(lesson.example.trim()).not.toBe('')
      expect(lesson.practice_question.trim()).not.toBe('')
      expect(lesson.hint.trim()).not.toBe('')
    }
  })
})
