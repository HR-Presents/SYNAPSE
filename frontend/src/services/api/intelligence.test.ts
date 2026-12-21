import { afterEach, describe, expect, it, vi } from 'vitest'
import { intelligenceApi } from './intelligence'
import { API_BASE_URL } from './config'

const graph = {
  nodes: [
    {
      id: 'linux.os',
      label: 'Operating system',
      mastery: 0.3,
      status: 'gap',
    },
    {
      id: 'linux.shell',
      label: 'Shell',
      mastery: 0.6,
      status: 'learning',
    },
  ],
  edges: [
    {
      source: 'linux.os',
      target: 'linux.shell',
      relation: 'prerequisite',
    },
  ],
}

const report = {
  session_id: 'session-1',
  topic_id: 'linux-fundamentals',
  total_answers: 0,
  findings: [],
  concepts: [],
  evidence: [],
}

function mockResponse(payload: unknown, status = 200) {
  const fetchMock = vi.fn().mockResolvedValue(
    new Response(JSON.stringify(payload), {
      status,
      headers: {
        'Content-Type': 'application/json',
      },
    }),
  )

  vi.stubGlobal('fetch', fetchMock)

  return fetchMock
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('Intelligence API', () => {
  it('retrieves the backend knowledge graph', async () => {
    const fetchMock = mockResponse(graph)

    const result = await intelligenceApi.getKnowledgeGraph('session-1')

    expect(result).toEqual(graph)

    expect(fetchMock).toHaveBeenCalledWith(
      `${API_BASE_URL}/knowledge-graph/session-1`,
      expect.objectContaining({ method: 'GET' }),
    )
  })

  it('retrieves the misconception report', async () => {
    const fetchMock = mockResponse(report)

    const result = await intelligenceApi.getMisconceptions('session-1')

    expect(result).toEqual(report)

    expect(fetchMock).toHaveBeenCalledWith(
      `${API_BASE_URL}/misconceptions/session-1`,
      expect.objectContaining({ method: 'GET' }),
    )
  })

  it('encodes graph session identifiers', async () => {
    const fetchMock = mockResponse(graph)

    await intelligenceApi.getKnowledgeGraph('session/1')

    expect(fetchMock).toHaveBeenCalledWith(
      `${API_BASE_URL}/knowledge-graph/session%2F1`,
      expect.anything(),
    )
  })

  it('encodes misconception session identifiers', async () => {
    const fetchMock = mockResponse({
      ...report,
      session_id: 'session/1',
    })

    await intelligenceApi.getMisconceptions('session/1')

    expect(fetchMock).toHaveBeenCalledWith(
      `${API_BASE_URL}/misconceptions/session%2F1`,
      expect.anything(),
    )
  })

  it('rejects invalid graph relationships', async () => {
    mockResponse({
      ...graph,
      edges: [
        {
          source: 'linux.os',
          target: 'missing-concept',
          relation: 'prerequisite',
        },
      ],
    })

    await expect(intelligenceApi.getKnowledgeGraph('session-1')).rejects.toMatchObject({
      code: 'INVALID_RESPONSE',
    })
  })

  it('rejects circular graph relationships', async () => {
    mockResponse({
      ...graph,
      edges: [
        ...graph.edges,
        {
          source: 'linux.shell',
          target: 'linux.os',
          relation: 'prerequisite',
        },
      ],
    })

    await expect(intelligenceApi.getKnowledgeGraph('session-1')).rejects.toMatchObject({
      code: 'INVALID_RESPONSE',
    })
  })

  it('rejects a mismatched misconception session', async () => {
    mockResponse({
      ...report,
      session_id: 'different-session',
    })

    await expect(intelligenceApi.getMisconceptions('session-1')).rejects.toThrow(
      'Misconception session verification failed.',
    )
  })

  it('rejects inconsistent evidence counts', async () => {
    mockResponse({
      ...report,
      total_answers: 5,
    })

    await expect(intelligenceApi.getMisconceptions('session-1')).rejects.toMatchObject({
      code: 'INVALID_RESPONSE',
    })
  })

  it('rejects empty graph session identifiers', () => {
    const fetchMock = mockResponse(graph)

    expect(() => intelligenceApi.getKnowledgeGraph('')).toThrow()

    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('rejects empty misconception session identifiers', async () => {
    const fetchMock = mockResponse(report)

    await expect(intelligenceApi.getMisconceptions('')).rejects.toThrow()

    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('propagates backend errors without fabricated graph data', async () => {
    mockResponse(
      {
        error: {
          code: 'SESSION_NOT_FOUND',
          message: 'Session not found.',
        },
      },
      404,
    )

    await expect(intelligenceApi.getKnowledgeGraph('session-1')).rejects.toMatchObject({
      status: 404,
    })
  })

  it('does not fabricate misconception results during outages', async () => {
    mockResponse({}, 503)

    await expect(intelligenceApi.getMisconceptions('session-1')).rejects.toMatchObject({
      status: 503,
    })
  })

  it('propagates network failures', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Network failure')))

    await expect(intelligenceApi.getKnowledgeGraph('session-1')).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
    })
  })

  it('propagates cancellation to the transport', async () => {
    const controller = new AbortController()

    controller.abort()

    const fetchMock = vi.fn().mockRejectedValue(new DOMException('Aborted', 'AbortError'))

    vi.stubGlobal('fetch', fetchMock)

    await expect(
      intelligenceApi.getKnowledgeGraph('session-1', controller.signal),
    ).rejects.toMatchObject({
      code: 'REQUEST_CANCELLED',
    })

    expect(fetchMock.mock.calls[0][1].signal.aborted).toBe(true)
  })
})
