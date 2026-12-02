import { useRef } from 'react'
import { useWorkCalendar } from '../work-calendar/calendar'
import { mergeCalendarEvents, useFamilyAgenda, type CalendarEvent } from '../davis/calendar'
import { useAppleCalendar } from '../apple/calendar'
import { eventOnDay } from '../lib/event-range'
import { eventsInMonth } from '../lib/events'
import { pagesInMonth } from '../lib/db'
import { dayOf, monthOf, WEEKDAY_LETTERS } from '../lib/calendar'
import { isoDay } from '../lib/format'
import { JOURNAL_NOTEBOOK } from '../lib/model'
import { useLive } from '../lib/useLive'
import {
  SOURCE_ORDER,
  SOURCES,
  setCalendarFilter,
  sourceOf,
  useCalendarFilter,
  useHiddenCalendars,
  type CalendarFilter,
} from '../lib/calendar-sources'

/* A month's events and written days, from every calendar the app reads. */
export function useMonthEvents(month: string) {
  const days = monthOf(month)
  const from = days[0].iso,
    to = days[41].iso
  const local = useLive(() => eventsInMonth(month), [month], []),
    pages = useLive(() => pagesInMonth(month), [month], []),
    family = useFamilyAgenda(),
    hidden = useHiddenCalendars(),
    apple = useAppleCalendar(from, to),
    work = useWorkCalendar(from, to)
  return {
    events: mergeCalendarEvents(local, family, from, to, apple, work, hidden),
    written: new Set(pages.filter((p) => p.notebook !== JOURNAL_NOTEBOOK).map(dayOf)),
  }
}

/* How full a day is, as Timepage shades it, in three depths. With every
   calendar counted the steps are wider — one or two, three or four, five or
   more — because the St. John feed puts a meeting on nearly every weekday,
   and a month where every day is the same shade says nothing. One calendar
   alone counts one, two, three or more. */
export function heatOf(events: CalendarEvent[], iso: string, filter: CalendarFilter): number {
  const n = events.filter((e) => eventOnDay(e, iso) && (filter === 'all' || sourceOf(e) === filter)).length
  if (filter !== 'all') return Math.min(n, 3)
  return n === 0 ? 0 : n <= 2 ? 1 : n <= 4 ? 2 : 3
}

interface Props {
  month: string
  events: CalendarEvent[]
  written: Set<string>
  selected?: string
  onPick: (iso: string) => void
  /* A swipe up or down on the days steps a month, as Timepage's does. */
  onStep?: (by: 1 | -1) => void
}

/* The month as Timepage draws it beside the timeline: each day a circle,
   filled deeper the fuller the day is, in the calendar's own colour when one
   calendar is picked and in the theme's when all are. Today is the white
   circle. A small dot under the number is Field Notes' own mark — something
   was written that day. */
export function HeatMonth({ month, events, written, selected, onPick, onStep }: Props) {
  const swipe = useRef<{ x: number; y: number } | null>(null)
  const filter = useCalendarFilter()
  const today = isoDay()
  const days = monthOf(month)
  const visible = days[35].inMonth ? days : days.slice(0, 35)
  const tint = filter === 'all' ? 'color-mix(in srgb, var(--th-raised) 78%, var(--th-soft))' : SOURCES[filter].color
  return (
    <div className={`heat${filter === 'all' ? '' : ' tinted'}`} style={{ ['--heat-tint' as string]: tint }}>
      <div className="heat-week" aria-hidden="true">
        {WEEKDAY_LETTERS.map((l, i) => (
          <span key={i}>{l}</span>
        ))}
      </div>
      <div
        className={`heat-grid${onStep ? ' steps' : ''}`}
        onTouchStart={(e) => {
          if (onStep) swipe.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }
        }}
        onTouchEnd={(e) => {
          const s = swipe.current
          swipe.current = null
          if (!s || !onStep) return
          const dx = e.changedTouches[0].clientX - s.x,
            dy = e.changedTouches[0].clientY - s.y
          if (Math.abs(dy) > 50 && Math.abs(dy) > Math.abs(dx) * 1.5) onStep(dy < 0 ? 1 : -1)
        }}
      >
        {visible.map((d) => {
          const heat = d.inMonth ? heatOf(events, d.iso, filter) : 0
          return (
            <button
              key={d.iso}
              className={[
                'heat-day',
                d.inMonth ? '' : 'outside',
                d.iso === today ? 'today' : '',
                d.iso === selected ? 'on' : '',
                written.has(d.iso) ? 'written' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              data-heat={heat}
              onClick={() => onPick(d.iso)}
              aria-label={`${d.iso}${heat ? `, ${['', 'light', 'busy', 'full'][heat]} day` : ''}`}
              aria-current={d.iso === today ? 'date' : undefined}
              aria-pressed={d.iso === selected}
            >
              <span>{d.date}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

/* Timepage's row of calendar dots: All, then each calendar with events this
   month. The picked one is filled and named. */
export function CalendarDots({ events }: { events: CalendarEvent[] }) {
  const filter = useCalendarFilter()
  const present = SOURCE_ORDER.filter((k) => events.some((e) => sourceOf(e) === k) || k === filter)
  const options: CalendarFilter[] = ['all', ...present]
  return (
    <div className="calendar-dots" role="radiogroup" aria-label="Shade the month by calendar">
      <span className="calendar-dots-name" aria-hidden="true">
        {filter === 'all' ? 'All calendars' : SOURCES[filter].name}
      </span>
      <span className="calendar-dots-row">
        {options.map((k) => (
          <button
            key={k}
            role="radio"
            aria-checked={filter === k}
            aria-label={k === 'all' ? 'All calendars' : SOURCES[k].name}
            title={k === 'all' ? 'All calendars' : SOURCES[k].name}
            className="calendar-dot"
            style={{ ['--dot' as string]: k === 'all' ? '#f6f3ec' : SOURCES[k].color }}
            onClick={() => setCalendarFilter(k)}
          />
        ))}
      </span>
    </div>
  )
}
