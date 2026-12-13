import { useCallback, useEffect, useState } from 'react'
import type { PoolDataSource, PoolRosters } from './types'

export interface PoolRostersState {
  rosters: PoolRosters | null
  isLoading: boolean
  error: string | null
  refresh: () => void
}

export function usePoolRosters(source: PoolDataSource): PoolRostersState {
  const [rosters, setRosters] = useState<PoolRosters | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [requestId, setRequestId] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setIsLoading(true)
    setError(null)

    source
      .load(controller.signal)
      .then((loadedRosters) => {
        if (!controller.signal.aborted) setRosters(loadedRosters)
      })
      .catch((loadError: unknown) => {
        if (controller.signal.aborted) return
        setError(
          loadError instanceof Error
            ? loadError.message
            : 'Could not load pool data.',
        )
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false)
      })

    return () => controller.abort()
  }, [source, requestId])

  const refresh = useCallback(() => setRequestId((current) => current + 1), [])

  return { rosters, isLoading, error, refresh }
}
