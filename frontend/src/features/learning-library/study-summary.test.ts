import { describe, expect, it } from 'vitest'
import { getLessons } from './curriculum'
import { getStudySummary } from './study-summary'
import { emptyStudyState, saveStudyState } from './study-storage'

const topic = 'linux-fundamentals'
const lessons = getLessons(topic)
const ids = lessons.map((lesson) => lesson.concept_id)

describe('Persistent learner summary', () => {
  it('recognizes a new learner', () => {
    expect(getStudySummary(topic)).toMatchObject({
      started: false,
      finished: false,
      completed: 0,
      total: 8,
      percentage: 0,
    })
  })

  it('restores completed lessons', () => {
    saveStudyState(topic, {
      ...emptyStudyState(),
      completed: ids.slice(0, 3),
    })

    expect(getStudySummary(topic)).toMatchObject({
      started: true,
      completed: 3,
      percentage: 38,
    })
  })

  it('restores the last opened concept', () => {
    saveStudyState(topic, {
      ...emptyStudyState(),
      index: 4,
    })

    expect(getStudySummary(topic)).toMatchObject({
      started: true,
      currentConcept: lessons[4]!.title,
    })
  })

  it('recognizes a completed course', () => {
    saveStudyState(topic, {
      ...emptyStudyState(),
      completed: ids,
    })

    expect(getStudySummary(topic)).toMatchObject({
      finished: true,
      completed: 8,
      percentage: 100,
    })
  })

  it('recognizes saved personal notes', () => {
    saveStudyState(topic, {
      ...emptyStudyState(),
      notes: { [ids[0]!]: 'My operating system notes' },
    })

    expect(getStudySummary(topic)?.started).toBe(true)
  })

  it('recognizes saved practice responses', () => {
    saveStudyState(topic, {
      ...emptyStudyState(),
      responses: { [ids[0]!]: 'My explanation' },
    })

    expect(getStudySummary(topic)?.started).toBe(true)
  })

  it('recognizes revealed hints', () => {
    saveStudyState(topic, {
      ...emptyStudyState(),
      hints: { [ids[0]!]: true },
    })

    expect(getStudySummary(topic)?.started).toBe(true)
  })

  it('keeps subject progress independent', () => {
    saveStudyState(topic, {
      ...emptyStudyState(),
      completed: ids.slice(0, 5),
    })

    expect(getStudySummary(topic)?.completed).toBe(5)

    expect(getStudySummary('networking-fundamentals')?.completed).toBe(0)
  })

  it('resolves canonical subject aliases', () => {
    expect(getStudySummary('linux')).toEqual(getStudySummary(topic))
  })

  it('rejects unsupported subjects', () => {
    expect(getStudySummary('unknown-subject')).toBeNull()
  })

  it('ignores obsolete and duplicate concept identifiers', () => {
    saveStudyState(topic, {
      ...emptyStudyState(),
      completed: [ids[0]!, ids[0]!, 'obsolete.concept'],
    })

    expect(getStudySummary(topic)?.completed).toBe(1)
  })

  it('recovers safely from malformed saved data', () => {
    localStorage.setItem(`synapse:study:v1:${topic}`, '{invalid')

    expect(getStudySummary(topic)).toMatchObject({
      started: false,
      completed: 0,
    })
  })
})
