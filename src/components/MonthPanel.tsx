import { useEffect, useRef, useState } from 'react'
import { CalendarDots, HeatMonth, useMonthEvents } from './HeatMonth'
import { EventRow } from './EventRow'
import { eventOnDay } from '../lib/event-range'
import { dayWord, stepMonth } from '../lib/calendar'
import { isoDay } from '../lib/format'
import { useDismiss } from '../lib/dismiss'

interface Props {
  open: boolean
  /* The day the timeline is showing when the panel opens. */
  around: string
  onClose: () => void
  /* Take the timeline to a day, and close. */
  onGo: (iso: string) => void
}

/* The month beside the timeline — what Timepage shows when the timeline is
   swiped to the right. A tap picks a day and lists it underneath; a second
   tap on the same day, or a tap on its heading, takes the timeline there. */
export function MonthPanel({ open, around, onClose, onGo }: Props) {
  const [month, setMonth] = useState(around.slice(0, 7)),
    [picked, setPicked] = useState(isoDay())
  const { events, written } = useMonthEvents(month)
  const panel = useRef<HTMLElement>(null)
  useDismiss(open, onClose)
  /* Each opening starts on the month being looked at, with today picked
     when today is in it. */
  useEffect(() => {
    if (!open) return
    const m = around.slice(0, 7)
    setMonth(m)
    setPicked(isoDay().startsWith(m) ? isoDay() : around)
    panel.current?.focus({ preventScroll: true })
  }, [open])
  const today = isoDay()
  const daily = events.filter((e) => eventOnDay(e, picked))
  const parts = new Date(month + '-01T12:00:00')
  /* A swipe back to the left closes it, the way it came. */
  const swipe = useRef<{ x: number; y: number } | null>(null)
  return (
    <aside
      ref={panel}
      className={`month-panel${open ? ' is-open' : ''}`}
      aria-label="Month"
      tabIndex={-1}
      aria-hidden={!open}
      inert={!open || undefined}
      onTouchStart={(e) => (swipe.current = { x: e.touches[0].clientX, y: e.touches[0].clientY })}
      onTouchEnd={(e) => {
        const s = swipe.current
        swipe.current = null
        if (!s) return
        const dx = e.changedTouches[0].clientX - s.x,
          dy = e.changedTouches[0].clientY - s.y
        if (dx < -60 && Math.abs(dx) > Math.abs(dy) * 1.5) onClose()
      }}
    >
      <header className="month-panel-head">
        <p>{month.slice(0, 4)}</p>
        <div>
          <h2>{parts.toLocaleDateString([], { month: 'long' })}</h2>
          <span className="month-panel-steps">
            <button aria-label="Previous month" title="Previous month" onClick={() => setMonth(stepMonth(month, -1))}>
              ‹
            </button>
            <button aria-label="Next month" title="Next month" onClick={() => setMonth(stepMonth(month, 1))}>
              ›
            </button>
          </span>
        </div>
      </header>
      <HeatMonth
        month={month}
        events={events}
        written={written}
        selected={picked}
        onPick={(iso) => (iso === picked ? onGo(iso) : setPicked(iso))}
      />
      <section className="month-panel-day">
        <h3>
          <button onClick={() => onGo(picked)} title="Show this day on the timeline">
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
      <CalendarDots events={events} />
    </aside>
  )
}
