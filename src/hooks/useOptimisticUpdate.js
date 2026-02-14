import { useCallback, useRef } from 'react'

/**
 * Hook for optimistic UI updates with automatic rollback on error
 * Ensures UI stays in sync across all panels
 */
export function useOptimisticUpdate() {
  const rollbackRef = useRef(null)

  const optimisticUpdate = useCallback((updateFn, rollbackFn) => {
    // Store rollback function
    rollbackRef.current = rollbackFn

    // Apply optimistic update
    updateFn()
  }, [])

  const commit = useCallback(() => {
    rollbackRef.current = null
  }, [])

  const rollback = useCallback(() => {
    if (rollbackRef.current) {
      rollbackRef.current()
      rollbackRef.current = null
    }
  }, [])

  return {
    optimisticUpdate,
    commit,
    rollback,
  }
}

