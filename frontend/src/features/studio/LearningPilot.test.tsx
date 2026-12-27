import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { LearningPilot } from './LearningPilot'
import { pilotForms } from './pilot-bank'

const key = 'synapse:linux-pilot:v1'

beforeEach(() => {
  localStorage.clear()
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

function consent() {
  fireEvent.click(screen.getByRole('checkbox'))
}

function complete(form: number, correct: boolean) {
  const groups = screen.getAllByRole('group')
  pilotForms[form].forEach((question, index) => {
    const selected = correct
      ? question.correct
      : (question.correct + 1) % question.options.length

    fireEvent.click(
      within(groups[index]).getAllByRole('radio')[selected],
    )

    fireEvent.change(
      within(groups[index]).getByRole('combobox'),
      { target: { value: '1' } },
    )
  })

  fireEvent.click(
    screen.getByRole('button', { name: 'Save assessment' }),
  )
}

it('requires voluntary consent', () => {
  render(<LearningPilot />)
  expect(screen.queryAllByRole('radio')).toHaveLength(0)
  consent()
  expect(screen.getAllByRole('group')).toHaveLength(8)
})

it('prevents incomplete assessment submission', () => {
  render(<LearningPilot />)
  consent()
  expect(
    screen.getByRole('button', { name: 'Save assessment' }),
  ).toBeDisabled()
  expect(localStorage.getItem(key)).toBeNull()
})

it('calculates correct scores and confidence error', () => {
  render(<LearningPilot />)
  consent()
  complete(0, true)
  const results = JSON.parse(localStorage.getItem(key)!)
  expect(results).toHaveLength(1)
  expect(results[0].score).toBe(1)
  expect(results[0].brier).toBe(0)
})

it('detects confidently incorrect responses', () => {
  render(<LearningPilot />)
  consent()
  complete(0, false)
  const results = JSON.parse(localStorage.getItem(key)!)
  expect(results[0].score).toBe(0)
  expect(results[0].brier).toBe(1)
})

it('restores completed baseline after remount', () => {
  const view = render(<LearningPilot />)
  consent()
  complete(0, true)
  view.unmount()
  render(<LearningPilot />)
  expect(screen.getByText(/Baseline: 100.0%/)).toBeInTheDocument()
  expect(
    screen.getByRole('heading', { name: 'Post-assessment' }),
  ).toBeInTheDocument()
})

it('measures observed gain and prevents early delayed recall', () => {
  render(<LearningPilot />)
  consent()
  complete(0, false)
  complete(1, true)
  expect(
    screen.getByText(/Observed score change: 100.0/),
  ).toBeInTheDocument()
  expect(
    screen.getByText(/Delayed check available after/),
  ).toBeInTheDocument()
  expect(
    screen.queryByRole('button', { name: 'Save assessment' }),
  ).not.toBeInTheDocument()
})

it('enables delayed recall after the required interval', () => {
  const at = Date.now() - 86400001
  localStorage.setItem(key, JSON.stringify([
    { score: 0.5, brier: 0.25, at: at - 1000, form: 0 },
    { score: 0.75, brier: 0.1, at, form: 1 },
  ]))

  render(<LearningPilot />)
  expect(
    screen.getByRole('heading', { name: 'Delayed recall' }),
  ).toBeInTheDocument()
  consent()
  complete(1, true)
  expect(JSON.parse(localStorage.getItem(key)!)).toHaveLength(3)
})

it('allows participants to delete their saved results', () => {
  vi.spyOn(window, 'confirm').mockReturnValue(true)
  render(<LearningPilot />)
  consent()
  complete(0, true)
  fireEvent.click(
    screen.getByRole('button', { name: 'Delete pilot record' }),
  )
  expect(localStorage.getItem(key)).toBeNull()
  expect(
    screen.getByRole('heading', { name: 'Baseline' }),
  ).toBeInTheDocument()
})
