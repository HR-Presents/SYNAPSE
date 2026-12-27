import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { DecisionExplorer } from './DecisionExplorer'
import { learningEngineApi } from '../../services/api/learning-engine'

vi.mock('../../services/api/learning-engine', () => ({ learningEngineApi: { getProgress: vi.fn() } }))
it('restricts comparisons to the same subject and requires permission', async () => {
  vi.mocked(learningEngineApi.getProgress).mockRejectedValue(new Error('Offline'))
  render(<DecisionExplorer sessions={[
    { sessionId: 'a', topicId: 'linux', title: 'Linux' },
    { sessionId: 'b', topicId: 'linux', title: 'Linux' },
    { sessionId: 'c', topicId: 'math', title: 'Math' },
  ]} />)
  fireEvent.change(screen.getByLabelText('First learning session'), { target: { value: 'a' } })
  expect(screen.getByLabelText('Comparison session')).not.toHaveTextContent('Math')
  const button = screen.getByRole('button', { name: 'Inspect learning decisions' })
  expect(button).toBeDisabled()
  fireEvent.click(screen.getByRole('checkbox'))
  fireEvent.click(button)
  expect(await screen.findByRole('alert')).toHaveTextContent('Offline')
  expect(learningEngineApi.getProgress).toHaveBeenCalledWith('a', expect.any(AbortSignal))
})
