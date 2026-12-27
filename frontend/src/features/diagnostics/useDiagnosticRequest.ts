import { useEffect, useRef } from 'react'

export function useDiagnosticRequest() {
  const active = useRef<AbortController | null>(null)

  function acquireRequest(): AbortController | null {
    if (active.current) return null

    const controller = new AbortController()
    active.current = controller

    return controller
  }

  function releaseRequest(controller: AbortController) {
    if (active.current === controller) {
      active.current = null
    }
  }

  function hasActiveRequest() {
    return active.current !== null
  }

  useEffect(() => {
    return () => {
      active.current?.abort()
      active.current = null
    }
  }, [])

  return {
    acquireRequest,
    releaseRequest,
    hasActiveRequest,
  }
}
