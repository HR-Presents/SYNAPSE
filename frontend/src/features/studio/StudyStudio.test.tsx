import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, expect, it, vi } from 'vitest'
import { AskSynapse, EvaluationDashboard } from './StudyStudio'
import { studioApi } from './studio-api'

vi.mock('./studio-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./studio-api')>()
  return { ...actual, studioApi: { ask: vi.fn(), evaluate: vi.fn() } }
})

beforeEach(() => {
  localStorage.clear()
  vi.resetAllMocks()
})

it('saves an actual curated reply and restores the conversation', async () => {
  const subjects = [
    {
      id: 'linux',
      title: 'Linux',
      description: '',
      status: 'available' as const,
    },
  ]
  vi.mocked(studioApi.ask).mockResolvedValue({
    answer: 'The operating system coordinates resources.',
    reference_ids: ['linux.os'],
    source: 'curated',
    fallback_reason: 'ai_disabled',
    latency_ms: null,
  })
  const view = render(<AskSynapse subjects={subjects} selected={null} sessions={[]} />)
  fireEvent.change(screen.getByLabelText('Your question'), {
    target: { value: 'What is an OS?' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Ask SYNAPSE' }))
  expect(await screen.findByText('Curated reference')).toBeInTheDocument()
  view.unmount()
  render(<AskSynapse subjects={subjects} selected={null} sessions={[]} />)
  expect(screen.getByText('What is an OS?')).toBeInTheDocument()
})

it('does not request learning evidence until consent is selected', async () => {
  vi.mocked(studioApi.evaluate).mockResolvedValue({
    sessions: [],
    unavailable_count: 1,
    interpretation: 'No causal inference.',
  })
  render(
    <EvaluationDashboard
      sessions={[{ sessionId: 'one', topicId: 'linux-fundamentals', title: 'Linux' }]}
    />,
  )
  expect(studioApi.evaluate).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('checkbox', { name: 'Linux · saved session 1' }))
  expect(await screen.findByText('1 sessions unavailable and excluded.')).toBeInTheDocument()
})
