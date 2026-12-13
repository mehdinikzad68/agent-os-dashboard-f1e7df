import { useCallback, useEffect, useRef, useState } from 'react'
export function useLiveRefresh<Value>(load: () => Promise<Value>, scope = '') {
  const loader = useRef(load)
  loader.current = load
  const [state, set] = useState<{ data?: Value; error?: string; loading: boolean; time?: number }>({
    loading: true,
  })
  const generation = useRef(0)
  const refresh = useCallback(async () => {
    const current = ++generation.current
    set((last) => ({ ...last, loading: true }))
    try {
      const data = await loader.current()
      if (current === generation.current) set({ loading: false, data, time: Date.now() })
    } catch (error) {
      if (current === generation.current)
        set((last) => ({ ...last, loading: false, error: (error as Error).message }))
    }
  }, [])
  useEffect(() => {
    set({ loading: true })
    void refresh()
    const timer = setInterval(refresh, 20000)
    return () => {
      generation.current++
      clearInterval(timer)
    }
  }, [refresh, scope])
  return {
    ...state,
    refresh,
    stale: !!state.time && (Boolean(state.error) || Date.now() - state.time > 40000),
  }
}
