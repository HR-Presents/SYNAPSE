import type { z } from 'zod'
import { ApiErrorSchema } from '../../schemas/api'
import { API_BASE_URL, API_TIMEOUT_MS } from './config'
import { ApiRequestError } from './errors'

interface RequestOptions {
  method?: 'GET' | 'POST'
  body?: unknown
  signal?: AbortSignal
  timeoutMs?: number
}

export async function apiRequest<T>(
  endpoint: string,
  schema: z.ZodType<T>,
  options: RequestOptions = {},
): Promise<T> {
  if (!endpoint.startsWith('/') || endpoint.startsWith('//')) {
    throw new ApiRequestError('Invalid API endpoint.', 'INVALID_ENDPOINT')
  }

  const timeout = AbortSignal.timeout(options.timeoutMs ?? API_TIMEOUT_MS)

  const signal = options.signal ? AbortSignal.any([options.signal, timeout]) : timeout

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: options.method ?? 'GET',
      headers: {
        Accept: 'application/json',
        ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal,
    })

    const payload: unknown = await response.json().catch(() => null)

    if (!response.ok) {
      const parsedError = ApiErrorSchema.safeParse(payload)

      throw new ApiRequestError(
        parsedError.success
          ? parsedError.data.error.message
          : `Request failed with status ${response.status}.`,
        parsedError.success ? parsedError.data.error.code : 'HTTP_ERROR',
        response.status,
      )
    }

    const result = schema.safeParse(payload)

    if (!result.success) {
      throw new ApiRequestError(
        'The server response does not match the API contract.',
        'INVALID_RESPONSE',
        response.status,
      )
    }

    return result.data
  } catch (error) {
    if (error instanceof ApiRequestError) {
      throw error
    }

    if (options.signal?.aborted) {
      throw new ApiRequestError('The request was cancelled.', 'REQUEST_CANCELLED')
    }

    if (timeout.aborted) {
      throw new ApiRequestError('The server took too long to respond.', 'REQUEST_TIMEOUT')
    }

    throw new ApiRequestError('Unable to connect to the SYNAPSE backend.', 'NETWORK_ERROR')
  }
}
