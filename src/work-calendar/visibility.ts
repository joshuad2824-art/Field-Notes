import { useSyncExternalStore } from 'react'

// Device-local display preference, not a calendar write. Only an explicitly
// classified occurrence is hidden; older or incomplete snapshots remain visible.
const KEY = 'field-notes.show-work-placeholders'
function read(): boolean {
  try { return localStorage.getItem(KEY) === 'true' } catch { return false }
}
let current = read()
const listeners = new Set<() => void>()
const subscribe = (fn: () => void) => {
  listeners.add(fn)
  return () => { listeners.delete(fn) }
}
export function setShowWorkPlaceholders(show: boolean) {
  if (current === show) return
  current = show
  try { localStorage.setItem(KEY, String(show)) } catch { /* keep in-memory choice */ }
  listeners.forEach((fn) => fn())
}
export function useShowWorkPlaceholders(): boolean {
  return useSyncExternalStore(subscribe, () => current, () => false)
}
