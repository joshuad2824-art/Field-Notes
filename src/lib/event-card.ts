import { useSyncExternalStore } from 'react'
import type { CalendarEvent } from '../davis/calendar'

/* The event card — what Timepage shows when an event is tapped. One card at a
   time, held here so any list in the app can raise it and the frame draws it
   once. Field Notes' own events still open their full page; the card is for
   the read-only calendars (Apple, St. John, Davis at Home), which used to do
   nothing at all when tapped. */
let current: CalendarEvent | null = null
const listeners = new Set<() => void>()
export function openEventCard(event: CalendarEvent) {
  current = event
  listeners.forEach((fn) => fn())
}
export function closeEventCard() {
  current = null
  listeners.forEach((fn) => fn())
}
export function useEventCard(): CalendarEvent | null {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn)
      return () => listeners.delete(fn)
    },
    () => current,
  )
}

/* "In 3 days", "In 2 hours", "Now", "2 hours ago" — the countdown under the
   card, as Timepage says it. Whole units only; the nearest one that is at
   least one. */
export function countdown(event: CalendarEvent, now = Date.now()): string {
  const start = new Date(`${event.date}T${event.startTime ?? '00:00'}:00`).getTime()
  const endDay = event.endDate ?? event.date
  /* A timed event with no end is taken as an hour long; an all-day one runs
     to the end of its last day. */
  const end = event.endTime
    ? new Date(`${endDay}T${event.endTime}:00`).getTime()
    : event.startTime
      ? start + 3600000
      : new Date(`${endDay}T23:59:59`).getTime()
  if (now >= start && now <= end) return 'Now'
  const ahead = start > now
  const ms = Math.abs((ahead ? start : end) - now)
  const minutes = Math.round(ms / 60000),
    hours = Math.round(ms / 3600000),
    days = Math.round(ms / 86400000)
  const unit =
    minutes < 60
      ? `${Math.max(1, minutes)} minute${minutes === 1 ? '' : 's'}`
      : hours < 36
        ? `${hours} hour${hours === 1 ? '' : 's'}`
        : `${days} day${days === 1 ? '' : 's'}`
  return ahead ? `In ${unit}` : `${unit[0].toUpperCase()}${unit.slice(1)} ago`
}
