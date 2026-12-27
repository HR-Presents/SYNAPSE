export class ApiRequestError extends Error {
  readonly code: string
  readonly status: number

  constructor(message: string, code = 'REQUEST_FAILED', status = 0) {
    super(message)
    this.name = 'ApiRequestError'
    this.code = code
    this.status = status
  }
}
