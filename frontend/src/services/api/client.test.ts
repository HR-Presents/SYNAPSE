import { afterEach, describe, expect, it, vi } from 'vitest'
import { TopicSchema } from '../../schemas/api'
import { apiRequest } from './client'
import { endpoints } from './endpoints'

const topic = {
  id: 'linux',
  title: 'Linux fundamentals',
  description: 'Operating system fundamentals',
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('SYNAPSE API client', () => {
  it('accepts valid API responses', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify(topic), {
          status: 200,
        }),
      ),
    )

    await expect(apiRequest('/topics', TopicSchema)).resolves.toEqual(topic)
  })

  it('rejects invalid response schemas', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ id: 'linux' }), {
          status: 200,
        }),
      ),
    )

    await expect(apiRequest('/topics', TopicSchema)).rejects.toMatchObject({
      code: 'INVALID_RESPONSE',
    })
  })

  it('preserves structured backend errors', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            error: {
              code: 'SESSION_NOT_FOUND',
              message: 'Session not found',
            },
          }),
          { status: 404 },
        ),
      ),
    )

    await expect(apiRequest('/sessions/missing', TopicSchema)).rejects.toMatchObject({
      code: 'SESSION_NOT_FOUND',
      status: 404,
    })
  })

  it('handles network failures', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))

    await expect(apiRequest('/topics', TopicSchema)).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
    })
  })

  it('rejects malformed endpoints', async () => {
    await expect(apiRequest('https://example.com', TopicSchema)).rejects.toMatchObject({
      code: 'INVALID_ENDPOINT',
    })
  })

  it('encodes session identifiers safely', () => {
    expect(endpoints.session('session/123')).toBe('/sessions/session%2F123')
  })

  it('handles non-JSON server errors', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response('Service unavailable', {
          status: 503,
        }),
      ),
    )

    await expect(apiRequest('/topics', TopicSchema)).rejects.toMatchObject({
      code: 'HTTP_ERROR',
      status: 503,
    })
  })

  it('sends JSON request bodies', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(topic), {
        status: 200,
      }),
    )

    vi.stubGlobal('fetch', fetchMock)

    await apiRequest('/sessions', TopicSchema, {
      method: 'POST',
      body: { topic_id: 'linux' },
    })

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/sessions'),
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ topic_id: 'linux' }),
      }),
    )
  })
})
