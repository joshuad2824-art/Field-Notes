import { restoreDavisConnection, handleDavisStorage } from './oauth'
import { workEvents, type WorkState } from '../work-calendar/calendar'
import { expandEvents } from '../lib/event-recurrence'
import { useEffect, useSyncExternalStore } from 'react'
import { davisAgenda, type AgendaState } from './agenda'
import { appleEvents, type AppleState } from '../apple/calendar'
import type { FieldEvent } from '../lib/model'
import { shownCalendars, type SourceKey } from '../lib/calendar-sources'
export type CalendarEvent = FieldEvent & { externalSource?: 'davis' | 'apple' | 'work'; stale?: boolean }
export function familyEvents(state: AgendaState): CalendarEvent[] {
  return (state.snapshot?.entries ?? []).filter(entry => entry.kind === 'event').map(entry => ({
    id: `davis:${entry.sourceId}`, title: entry.title, date: entry.startDate, endDate: entry.endDate,
    startTime: entry.time, location: entry.location, note: entry.note, created: 0, updated: 0,
    externalSource: 'davis', stale: state.status !== 'ready',
  }))
}
// Native events, then the read-only outside calendars: Davis (family), Apple and
// St. John — less any calendar switched off in Settings (`useHiddenCalendars`).
export function mergeCalendarEvents(local: FieldEvent[], state: AgendaState, from?: string, to?: string, apple?: AppleState, work?: WorkState, hidden: readonly SourceKey[] = []): CalendarEvent[] {
  return shownCalendars([...(from && to ? expandEvents(local, from, to) : local), ...familyEvents(state), ...(apple ? appleEvents(apple, from, to) : []), ...(work ? workEvents(work, from, to) : [])], hidden).sort((a, b) => a.date.localeCompare(b.date) || (a.startTime ?? '').localeCompare(b.startTime ?? '') || a.title.localeCompare(b.title))
}
export function useFamilyAgenda() { return useSyncExternalStore(davisAgenda.subscribe, davisAgenda.getSnapshot) }
export function useFamilyRefresh() {
  useEffect(() => {
    restoreDavisConnection()
    window.addEventListener('storage', handleDavisStorage)
    const refresh = () => { if (document.visibilityState === 'visible' && !['setup', 'disconnected', 'denied'].includes(davisAgenda.getSnapshot().status)) void davisAgenda.refresh() }
    const timer = window.setInterval(refresh, 5 * 60_000)
    window.addEventListener('online', refresh); document.addEventListener('visibilitychange', refresh)
    return () => { window.removeEventListener('storage', handleDavisStorage); window.clearInterval(timer); window.removeEventListener('online', refresh); document.removeEventListener('visibilitychange', refresh) }
  }, [])
}
