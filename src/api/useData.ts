import { useCallback, useEffect, useRef, useState } from 'react'

type Entry = { data: unknown; time: number }

// Einfacher Zwischenspeicher, damit beim Seitenwechsel nicht neu geladen werden muss.
const cache = new Map<string, Entry>()
const MAX_AGE = 5 * 60 * 1000

type State<T> = {
  data: T | undefined
  error: Error | undefined
  loading: boolean
  reload: () => void
}

/**
 * Lädt Daten mit Zwischenspeicher.
 * `refresh` lädt im Hintergrund regelmäßig nach (z. B. während ein Spiel läuft),
 * ohne die vorhandenen Daten auszublenden.
 */
export function useData<T>(
  key: string,
  load: () => Promise<T>,
  refresh?: number | ((data: T | undefined) => number | undefined),
): State<T> {
  const [data, setData] = useState<T | undefined>(() => cache.get(key)?.data as T | undefined)
  const [error, setError] = useState<Error>()
  const [loading, setLoading] = useState(() => !cache.has(key))
  const [tick, setTick] = useState(0)
  const force = useRef(false)
  const loadRef = useRef(load)

  useEffect(() => {
    loadRef.current = load
  })

  const reload = useCallback(() => {
    force.current = true
    if (!cache.has(key)) setLoading(true)
    setTick((t) => t + 1)
  }, [key])

  useEffect(() => {
    const entry = cache.get(key)
    const fresh = !force.current && entry && Date.now() - entry.time < MAX_AGE
    force.current = false
    if (fresh) return

    let active = true
    loadRef.current()
      .then((d) => {
        cache.set(key, { data: d, time: Date.now() })
        if (active) {
          setData(d)
          setError(undefined)
        }
      })
      .catch((e: unknown) => {
        if (active) setError(e instanceof Error ? e : new Error(String(e)))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [key, tick])

  const refreshMs = typeof refresh === 'function' ? refresh(data) : refresh

  useEffect(() => {
    if (!refreshMs) return
    const timer = window.setInterval(reload, refreshMs)
    return () => window.clearInterval(timer)
  }, [refreshMs, reload])

  return { data, error, loading, reload }
}

/** Aktuelle Uhrzeit als State, die sich im angegebenen Abstand erneuert. */
export function useNow(intervalMs = 30_000): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), intervalMs)
    return () => window.clearInterval(t)
  }, [intervalMs])
  return now
}
