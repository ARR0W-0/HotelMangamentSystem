import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Shared hook for managing data refresh across all panels
 * Provides consistent refresh intervals and automatic refresh on window focus
 */
export function useDataRefresh(refreshFn, options = {}) {
  const {
    interval = 30000, // 30 seconds default
    enabled = true,
    refreshOnFocus = true,
    refreshOnVisibility = true,
  } = options

  const [isRefreshing, setIsRefreshing] = useState(false)
  const [lastRefresh, setLastRefresh] = useState(null)
  const [error, setError] = useState(null)
  const intervalRef = useRef(null)
  const isMountedRef = useRef(true)

  const refresh = useCallback(
    async (quiet = false) => {
      if (!isMountedRef.current) return

      if (!quiet) {
        setIsRefreshing(true)
      }
      setError(null)

      try {
        await refreshFn()
        setLastRefresh(new Date())
      } catch (err) {
        console.error('Data refresh error:', err)
        setError(err?.message ?? 'Failed to refresh data')
      } finally {
        if (isMountedRef.current && !quiet) {
          setIsRefreshing(false)
        }
      }
    },
    [refreshFn]
  )

  // Set up interval refresh
  useEffect(() => {
    if (!enabled) return

    intervalRef.current = setInterval(() => {
      refresh(true) // Quiet refresh in background
    }, interval)

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [enabled, interval, refresh])

  // Refresh on window focus
  useEffect(() => {
    if (!refreshOnFocus) return

    const handleFocus = () => {
      refresh(true)
    }

    window.addEventListener('focus', handleFocus)
    return () => window.removeEventListener('focus', handleFocus)
  }, [refreshOnFocus, refresh])

  // Refresh on visibility change
  useEffect(() => {
    if (!refreshOnVisibility) return

    const handleVisibilityChange = () => {
      if (!document.hidden) {
        refresh(true)
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange)
  }, [refreshOnVisibility, refresh])

  // Initial load
  useEffect(() => {
    isMountedRef.current = true
    refresh(false) // Initial load with loading state

    return () => {
      isMountedRef.current = false
    }
  }, []) // Only on mount

  return {
    refresh,
    isRefreshing,
    lastRefresh,
    error,
  }
}

