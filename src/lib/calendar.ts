/* Extension explicit, because `lib/digest.ts` pulls this in on node — see the
   note at the top of that file. */
import { isoDay } from './format.ts'
import type { Page } from './model'

/* The day a page sits on, in one place.

   `entryDate` when the page has been given one, and the day it was written
   otherwise. Written, not last touched: a journal whose March page jumps to
   August because a typo was fixed in it is telling you about the typo, not
   about March. */
export function dayOf(page: Pick<Page, 'entryDate' | 'created'>): string {
  return page.entryDate ?? isoDay(page.created)
}

export function isoMonth(iso: string): string {
  return iso.slice(0, 7)
}

export function monthNow(): string {
  return isoMonth(isoDay())
}

/* A calendar month is always six weeks of seven, so the grid never changes
   height as you step through the year and the page under it never jumps. */
export interface CalendarDay {
  iso: string
  date: number
  inMonth: boolean
}

export function monthOf(month: string): CalendarDay[] {
  const [y, m] = month.split('-').map(Number)
  const first = new Date(y, m - 1, 1)
  const start = new Date(first)
  start.setDate(1 - first.getDay())

  return Array.from({ length: 42 }, (_, i) => {
    const day = new Date(start)
    day.setDate(start.getDate() + i)
    return {
      iso: isoDay(day.getTime()),
      date: day.getDate(),
      inMonth: day.getMonth() === m - 1,
    }
  })
}

export function stepMonth(month: string, by: number): string {
  const [y, m] = month.split('-').map(Number)
  const at = new Date(y, m - 1 + by, 1)
  return `${at.getFullYear()}-${String(at.getMonth() + 1).padStart(2, '0')}`
}

const monthYear = new Intl.DateTimeFormat([], { month: 'long', year: 'numeric' })
const monthOnly = new Intl.DateTimeFormat([], { month: 'long' })

export function monthParts(month: string): { month: string; year: string } {
  const [y, m] = month.split('-').map(Number)
  const at = new Date(y, m - 1, 1)
  return { month: monthOnly.format(at), year: String(y) }
}

export function monthLabel(month: string): string {
  const [y, m] = month.split('-').map(Number)
  return monthYear.format(new Date(y, m - 1, 1))
}

/* Sunday first, to match the strip this grew out of. */
export const WEEKDAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']

/* The week number as a North American calendar counts it, which is what
   Timepage shows and what Joshua reads: weeks start on Sunday, and week 1 is
   the week that holds January 1. December 1, 2026 is in week 49. */
export function weekNumber(iso: string): number {
  const day = new Date(iso + 'T12:00:00')
  const jan1 = new Date(day.getFullYear(), 0, 1, 12)
  const firstSunday = new Date(jan1)
  firstSunday.setDate(jan1.getDate() - jan1.getDay())
  return Math.floor(Math.round((day.getTime() - firstSunday.getTime()) / 86400000) / 7) + 1
}

/* "Today", "Tomorrow", "Yesterday", or the weekday — how a day is named at the
   top of its own sheet. */
export function dayWord(iso: string, today: string): string {
  const diff = Math.round(
    (new Date(iso + 'T12:00:00').getTime() - new Date(today + 'T12:00:00').getTime()) / 86400000,
  )
  if (diff === 0) return 'Today'
  if (diff === 1) return 'Tomorrow'
  if (diff === -1) return 'Yesterday'
  return new Date(iso + 'T12:00:00').toLocaleDateString([], { weekday: 'long' })
}
