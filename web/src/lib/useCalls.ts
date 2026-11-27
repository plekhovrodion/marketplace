import { useCallback, useEffect, useRef, useState } from 'react'
import type { CallMap, CallState } from './types'
import { AuthError, loadChanges, putCall } from './api'

/**
 * Итоги звонков выбранного города. Источник правды — сервер:
 * правки сразу пишутся туда (очередь на каждый кружок), а изменения других операторов подтягиваются опросом.
 */
export function useCalls(city: string, onAuthLost: () => void) {
  const [calls, setCalls] = useState<CallMap>({})
  const all = useRef<Record<string, CallMap>>({})
  const since = useRef<Record<string, number>>({})
  const cityRef = useRef(city); cityRef.current = city
  const authRef = useRef(onAuthLost); authRef.current = onAuthLost
  const queue = useRef(new Map<string, Promise<void>>())
  const pending = useRef(new Map<string, number>()) // ключ -> число неотправленных правок
  const dirty = useRef(new Set<string>())           // не удалось отправить, повторяем
  const [saveError, setSaveError] = useState(false)

  const show = (c: string) => { if (c === cityRef.current) setCalls(all.current[c]) }

  const push = useCallback((c: string, id: string) => {
    const key = c + '|' + id
    pending.current.set(key, (pending.current.get(key) || 0) + 1)
    const prev = queue.current.get(key) ?? Promise.resolve()
    const p = prev
      .then(() => putCall(c, id, all.current[c]?.[id] ?? {}))
      .then(saved => {
        dirty.current.delete(key)
        if (!dirty.current.size) setSaveError(false)
        if ((pending.current.get(key) || 0) <= 1) { // новых правок нет: берём то, что слил сервер
          all.current[c] = { ...all.current[c], [id]: saved }
          show(c)
        }
      })
      .catch(e => {
        if (e instanceof AuthError) authRef.current()
        dirty.current.add(key); setSaveError(true)
      })
      .finally(() => pending.current.set(key, (pending.current.get(key) || 1) - 1))
    queue.current.set(key, p)
  }, [])

  const init = useCallback((c: string, m: CallMap, now: number) => {
    all.current[c] = m
    since.current[c] = now
    show(c)
  }, [])
  const reset = useCallback(() => setCalls({}), [])
  const save = useCallback((id: string, patch: Partial<CallState>) => {
    const c = cityRef.current
    all.current[c] = { ...all.current[c], [id]: { ...all.current[c]?.[id], ...patch } }
    setCalls(all.current[c])
    push(c, id)
  }, [push])

  useEffect(() => {
    const t = setInterval(async () => {
      for (const k of [...dirty.current]) { const [c, ...r] = k.split('|'); push(c, r.join('|')) }
      const c = cityRef.current
      if (since.current[c] == null || document.hidden) return
      try {
        const d = await loadChanges(c, since.current[c])
        let changed = false
        for (const [id, v] of Object.entries(d.calls)) {
          const key = c + '|' + id
          if ((pending.current.get(key) || 0) > 0 || dirty.current.has(key)) continue
          all.current[c] = { ...all.current[c], [id]: v }; changed = true
        }
        since.current[c] = Math.max(since.current[c], d.now)
        if (changed) show(c)
      } catch (e) { if (e instanceof AuthError) authRef.current() }
    }, 8000)
    return () => clearInterval(t)
  }, [push])

  return { calls, init, reset, save, saveError }
}
