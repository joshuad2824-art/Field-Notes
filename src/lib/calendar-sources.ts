import { useSyncExternalStore } from 'react'
import type { CalendarEvent } from '../davis/calendar'

/* Which calendar an event belongs to, and the colour its bar already wears.
   The colours are the ones the event rows have always drawn (redesign.css):
   brass for Joshua's own, green for Family, grey-teal for Davis at Home, and
   rose for the two read-only feeds, Apple and St. John. Named here once so the
   month's filter and the rows cannot disagree. */
export type SourceKey = 'joshua' | 'family' | 'davis' | 'apple' | 'work'
export type CalendarFilter = 'all' | SourceKey

export const SOURCES: Record<SourceKey, { name: string; color: string }> = {
  joshua: { name: 'Joshua', color: '#c5ae67' },
  family: { name: 'Family', color: '#81a569' },
  davis: { name: 'Davis at Home', color: '#9cb1b2' },
  apple: { name: 'Apple Calendar', color: '#c98f98' },
  work: { name: 'St. John', color: '#c98f98' },
}
export const SOURCE_ORDER: SourceKey[] = ['joshua', 'family', 'davis', 'apple', 'work']

export function sourceOf(event: CalendarEvent): SourceKey {
  if (event.externalSource === 'davis') return 'davis'
  if (event.externalSource === 'apple') return 'apple'
  if (event.externalSource === 'work') return 'work'
  return event.calendarTarget === 'Family' ? 'family' : 'joshua'
}

/* The month's filter — Timepage's row of calendar dots. A preference of the
   device, like the calendar's colour: it only changes how the month is
   shaded, never what the timeline lists. */
const KEY = 'field-notes.calendar-filter'
function read(): CalendarFilter {
  try {
    const v = localStorage.getItem(KEY)
    return v && (v === 'all' || v in SOURCES) ? (v as CalendarFilter) : 'all'
  } catch {
    return 'all'
  }
}
let current: CalendarFilter = read()
const listeners = new Set<() => void>()
export function setCalendarFilter(next: CalendarFilter) {
  current = next
  try {
    localStorage.setItem(KEY, next)
  } catch {
    /* a blocked store is not a reason to stop */
  }
  listeners.forEach((fn) => fn())
}
export function useCalendarFilter(): CalendarFilter {
  const picked = useSyncExternalStore(
    (fn) => {
      listeners.add(fn)
      return () => listeners.delete(fn)
    },
    () => current,
  )
  /* A calendar switched off can't shade the month; the pick is kept for when
     it comes back on. */
  const off = useHiddenCalendars()
  return picked !== 'all' && off.includes(picked) ? 'all' : picked
}

/* Which calendars are shown at all (December 2, Joshua): a calendar switched
   off here leaves the timeline, the month, the day, the agenda, Today and the
   widgets together, because every one of them takes its events through
   mergeCalendarEvents. Unlike the filter above, which only shades the month,
   this decides what is listed. A preference of the device, beside the filter,
   and only ever a list of what is hidden: a calendar the app learns to read
   later arrives switched on. Nothing is fetched differently, so switching one
   back on is instant. */
const HIDDEN_KEY = 'field-notes.hidden-calendars'
function readHidden(): readonly SourceKey[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(HIDDEN_KEY) ?? '[]')
    return Array.isArray(parsed) ? SOURCE_ORDER.filter((k) => parsed.includes(k)) : []
  } catch {
    return []
  }
}
let hidden: readonly SourceKey[] = readHidden()
const hiddenListeners = new Set<() => void>()
export function getHiddenCalendars(): readonly SourceKey[] {
  return hidden
}
export function setCalendarShown(key: SourceKey, shown: boolean) {
  hidden = SOURCE_ORDER.filter((k) => (k === key ? !shown : hidden.includes(k)))
  try {
    localStorage.setItem(HIDDEN_KEY, JSON.stringify(hidden))
  } catch {
    /* a blocked store is not a reason to stop */
  }
  hiddenListeners.forEach((fn) => fn())
}
export function useHiddenCalendars(): readonly SourceKey[] {
  return useSyncExternalStore(
    (fn) => {
      hiddenListeners.add(fn)
      return () => hiddenListeners.delete(fn)
    },
    getHiddenCalendars,
    getHiddenCalendars,
  )
}
export function shownCalendars<E extends CalendarEvent>(events: E[], off: readonly SourceKey[]): E[] {
  return off.length ? events.filter((e) => !off.includes(sourceOf(e))) : events
}
