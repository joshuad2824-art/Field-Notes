import { StudyMonth, StudyYear } from './StudyLettering'
import { Icon } from './Icon'
import { selectCalendarDate, setCalendarLens, type CalendarLens } from '../lib/calendar-view'
import { useEffect, useRef, useState } from 'react'
import { CalendarDots, HeatMonth, useMonthEvents } from './HeatMonth'
import { EventRow } from './EventRow'
import { eventOnDay } from '../lib/event-range'
import { dayWord, stepMonth } from '../lib/calendar'
import { isoDay } from '../lib/format'
import { useDismiss } from '../lib/dismiss'
import { navigate, to } from '../lib/router'

/* Where the month stays put beside the timeline instead of sliding in — a
   desk, the iPad on its side, and the iPad mini upright (744). Between 820
   and 999 (a larger iPad upright) the day sheet already takes a column, and
   a third would leave the timeline too narrow to read, so the month slides
   in there as it does on a phone. */
export const MONTH_DOCKED = '(min-width: 1000px), (min-width: 700px) and (max-width: 819px)'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

interface Props {
  open: boolean
  /* The day the timeline is showing when the panel opens. */
  around: string
  selectedDay?: string
  onClose: () => void
  /* Take the timeline to a day, and close. */
  onGo: (iso: string) => void
  /* Open a day whole — the day's heading under the month. */
  onOpen?: (iso: string) => void
  /* Kept beside the timeline rather than slid in (Timepage on a desk). */
  docked?: boolean
  /* Standing outside the calendar — the notebooks' left column on a desk
     (December 3). Neither view is the one on screen, so both are ways in. */
  away?: boolean
  editorial?: boolean
}

/* The month beside the timeline — what Timepage shows when the timeline is
   swiped to the right. A tap picks a day and lists it underneath; a second
   tap on the same day takes the timeline there, and a tap on its heading
   opens the day whole. A swipe up or down on the days steps the month.

   Docked, it is Timepage's desk sidebar instead: the two views, the year, the
   twelve months, the shaded month and the calendar dots. A day is one tap
   there, because the day sheet already shows the day. */
export function MonthPanel({ open, around, selectedDay, onClose, onGo, onOpen, docked = false, away = false, editorial = false }: Props) {
  const [month, setMonth] = useState(around.slice(0, 7)),
    [picked, setPicked] = useState(isoDay())
  const { events, written } = useMonthEvents(month)
  const panel = useRef<HTMLElement>(null)
  useDismiss(open && !docked, onClose)
  /* Each opening starts on the month being looked at, with today picked
     when today is in it. */
  useEffect(() => {
    if (!open || docked) return
    const m = around.slice(0, 7)
    setMonth(m)
    setPicked(isoDay().startsWith(m) ? isoDay() : around)
    panel.current?.focus({ preventScroll: true })
  }, [open])
  /* Docked, the month follows the timeline as it scrolls. */
  const aroundMonth = around.slice(0, 7)
  useEffect(() => {
    if (docked) setMonth(aroundMonth)
  }, [docked, aroundMonth])
  const today = isoDay()
  const daily = events.filter((e) => eventOnDay(e, picked))
  const parts = new Date(month + '-01T12:00:00')
  const year = Number(month.slice(0, 4))
  /* A swipe back to the left closes it, the way it came. */
  const swipe = useRef<{ x: number; y: number } | null>(null)
  const shown = docked || open
  const openView = (lens: CalendarLens) => {
    const candidate = docked ? selectedDay ?? around : picked
    const date = candidate.startsWith(month) ? candidate : month === aroundMonth ? around : month + '-01'
    selectCalendarDate(date)
    setCalendarLens(lens)
    onClose()
    navigate(to.calendar(month))
  }
  return (
    <aside
      ref={panel}
      className={`month-panel${shown ? ' is-open' : ''}${docked ? ' is-docked' : ''}${editorial ? ' is-editorial' : ''}`}
      aria-label="Month"
      tabIndex={-1}
      aria-hidden={!shown}
      inert={!shown || undefined}
      aria-keyshortcuts={editorial ? 'PageUp PageDown Home' : undefined}
      onKeyDown={(e) => {
        if (!editorial || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
        if (e.key === 'PageUp' || e.key === 'PageDown' || e.key === 'Home') {
          e.preventDefault()
          if (!e.repeat) {
            if (e.key === 'Home') { setMonth(today.slice(0, 7)); onGo(today) }
            else setMonth(stepMonth(month, e.key === 'PageDown' ? 1 : -1))
          }
        }
      }}
      onTouchStart={(e) => {
        if (!docked) swipe.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }
      }}
      onTouchEnd={(e) => {
        const s = swipe.current
        swipe.current = null
        if (!s) return
        const dx = e.changedTouches[0].clientX - s.x,
          dy = e.changedTouches[0].clientY - s.y
        if (dx < -60 && Math.abs(dx) > Math.abs(dy) * 1.5) onClose()
      }}
    >
      {editorial ? (
        <header className="month-panel-head">
          <h2><StudyMonth name={parts.toLocaleDateString([], { month: 'long' })} year={year} /></h2>
          {/* A compact browser can be mouse-only. Keep navigation reachable
              without touch, not an extra year/month picker panel. */}
          <div className="editorial-mouse-step" aria-label="Change month">
            <button type="button" aria-label="Previous month" onClick={() => setMonth(stepMonth(month, -1))}><Icon name="back" /></button>
            <button type="button" aria-label="Next month" onClick={() => setMonth(stepMonth(month, 1))}><Icon name="forward" /></button>
          </div>
        </header>
      ) : docked ? (
        <>
          <nav className="month-panel-views" aria-label="Calendar view">
            <button
              aria-label="Timeline"
              title="Timeline"
              aria-pressed={!away}
              className={away ? '' : 'is-on'}
              onClick={away ? () => navigate(to.day(today)) : undefined}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
                <path d="M9.5 4.5v15" />
              </svg>
            </button>
            <button aria-label="Month grid" title="Month grid" onClick={() => openView('month')}>
              <Icon name="calendar" />
            </button>
            <button aria-label="Week schedule" title="Week schedule" onClick={() => openView('week')}>
              <Icon name="week" />
            </button>
          </nav>
          <div className="month-panel-year">
            <StudyYear year={year} />
            <span className="month-panel-steps">
              <button
                aria-label="Previous year"
                title="Previous year"
                onClick={() => setMonth(`${year - 1}${month.slice(4)}`)}
              >
                <Icon name="back" />
              </button>
              <button
                aria-label="Next year"
                title="Next year"
                onClick={() => setMonth(`${year + 1}${month.slice(4)}`)}
              >
                <Icon name="forward" />
              </button>
            </span>
          </div>
          <div className="month-panel-chips" role="group" aria-label={`Months of ${year}`}>
            {MONTHS.map((m, i) => {
              const key = `${year}-${String(i + 1).padStart(2, '0')}`
              return (
                <button
                  key={m}
                  className={`${key === month ? 'is-on' : ''}${key === today.slice(0, 7) ? ' is-now' : ''}`}
                  aria-pressed={key === month}
                  onClick={() => setMonth(key)}
                >
                  {m}
                </button>
              )
            })}
          </div>
          <h2 className="month-panel-name"><StudyMonth name={parts.toLocaleDateString([], { month: 'long' })} /></h2>
        </>
      ) : (
        <header className="month-panel-head">
          <p><StudyYear year={month.slice(0, 4)} /></p>
          <h2><StudyMonth name={parts.toLocaleDateString([], { month: 'long' })} /></h2>
        </header>
      )}
      <HeatMonth
        month={month}
        events={events}
        written={written}
        selected={editorial ? selectedDay : docked ? undefined : picked}
        onStep={(by) => setMonth(stepMonth(month, by))}
        onPick={(iso) => (docked || editorial || iso === picked ? onGo(iso) : setPicked(iso))}
      />
      {docked || editorial ? null : (
        <section className="month-panel-day">
          <h3>
            <button onClick={() => (onOpen ?? onGo)(picked)} title="Open this day">
              {Math.abs(new Date(picked + 'T12:00:00').getTime() - new Date(today + 'T12:00:00').getTime()) <= 86400000
                ? dayWord(picked, today)
                : new Date(picked + 'T12:00:00').toLocaleDateString([], {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                  })}
            </button>
          </h3>
          {daily.map((e) => (
            <EventRow key={e.id} event={e} />
          ))}
          {!daily.length ? <p>Nothing on the calendar.</p> : null}
        </section>
      )}
      <CalendarDots events={events} />
      {editorial && (
        <button className="month-panel-today" onClick={() => { setMonth(today.slice(0, 7)); onGo(today) }} aria-label="Go to today">
          Today
        </button>
      )}
    </aside>
  )
}
