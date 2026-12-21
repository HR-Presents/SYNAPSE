import { beforeEach, describe, expect, it } from 'vitest'
import { emptyStudyState, loadStudyState, saveStudyState, resetStudyState } from './study-storage'

const topic = 'linux-fundamentals'
const concepts = ['linux.os', 'linux.shell']

beforeEach(() => {
  localStorage.clear()
})

describe('Persistent study storage', () => {
  it('initializes an empty learning state', () => {
    expect(loadStudyState(topic, concepts)).toEqual(emptyStudyState())
  })

  it('preserves completed lessons', () => {
    const state = emptyStudyState()
    state.completed = ['linux.os']

    expect(saveStudyState(topic, state)).toBe(true)

    expect(loadStudyState(topic, concepts).completed).toEqual(['linux.os'])
  })

  it('resumes the last visited lesson', () => {
    const state = emptyStudyState()
    state.index = 1

    saveStudyState(topic, state)

    expect(loadStudyState(topic, concepts).index).toBe(1)
  })

  it('preserves personal notes and responses', () => {
    const state = emptyStudyState()
    state.notes['linux.os'] = 'My notes'
    state.responses['linux.os'] = 'My explanation'

    saveStudyState(topic, state)

    const loaded = loadStudyState(topic, concepts)

    expect(loaded.notes['linux.os']).toBe('My notes')
    expect(loaded.responses['linux.os']).toBe('My explanation')
  })

  it('isolates progress between subjects', () => {
    const state = emptyStudyState()
    state.completed = ['linux.os']

    saveStudyState(topic, state)

    expect(loadStudyState('networking-fundamentals', ['net.basics']).completed).toEqual([])
  })

  it('handles malformed stored data', () => {
    localStorage.setItem('synapse:study:v1:linux-fundamentals', 'invalid JSON')

    expect(loadStudyState(topic, concepts)).toEqual(emptyStudyState())
  })

  it('removes obsolete concept identifiers', () => {
    const state = emptyStudyState()
    state.completed = ['linux.os', 'obsolete']

    saveStudyState(topic, state)

    expect(loadStudyState(topic, concepts).completed).toEqual(['linux.os'])
  })

  it('clamps invalid lesson positions', () => {
    const state = emptyStudyState()
    state.index = 100

    saveStudyState(topic, state)

    expect(loadStudyState(topic, concepts).index).toBe(1)
  })

  it('resets saved study progress', () => {
    const state = emptyStudyState()
    state.index = 1

    saveStudyState(topic, state)

    expect(resetStudyState(topic)).toBe(true)
    expect(loadStudyState(topic, concepts)).toEqual(emptyStudyState())
  })
})
