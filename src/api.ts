import { useEffect, useRef, useState } from 'react'
import type { PublicState } from './types'

export async function api<T>(path: string, body?: unknown, method = body ? 'POST' : 'GET'): Promise<T> {
  const res = await fetch(path, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
  const json = (await res.json().catch(() => ({}))) as T & { error?: string; message?: string }
  if (!res.ok) throw new Error(json.error || json.message || `HTTP ${res.status}`)
  return json
}

export function useOffice(pollMs = 2500) {
  const [state, setState] = useState<PublicState | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [tick, setTick] = useState(0)
  const mounted = useRef(true)

  useEffect(() => {
    mounted.current = true
    let timer: ReturnType<typeof setTimeout>
    const load = async () => {
      try {
        const next = await api<PublicState>('/api/state')
        if (!mounted.current) return
        setState(next)
        setError(null)
      } catch (err) {
        if (mounted.current) setError(err instanceof Error ? err.message : String(err))
      } finally {
        if (mounted.current) timer = setTimeout(load, pollMs)
      }
    }
    void load()
    return () => {
      mounted.current = false
      clearTimeout(timer)
    }
  }, [pollMs, tick])

  return { state, error, refresh: () => setTick((n) => n + 1) }
}

export function fmtDuration(ms: number): string {
  const s = Math.floor(ms / 1000)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  if (h) return `${h}h ${String(m).padStart(2, '0')}m`
  if (m) return `${m}m ${String(sec).padStart(2, '0')}s`
  return `${sec}s`
}

export function fmtClock(ts: number | null): string {
  if (!ts) return '--:--:--'
  return new Date(ts).toLocaleTimeString('id-ID', { hour12: false })
}

export function fmtDate(ts: number): string {
  return new Date(ts).toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
}

export function fmtBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`
}

export function pct(done: number, total: number): number {
  if (!total) return 0
  return Math.min(100, Math.round((done / total) * 100))
}
