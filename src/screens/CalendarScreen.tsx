import { Icon } from '../components/Icon'
import { StudyToday, StudyMonth } from '../components/StudyLettering'
import { useEffect, useRef } from 'react'
import { shiftDate } from '../lib/event-recurrence'
import { useWorkCalendar } from '../work-calendar/calendar'
import { openEventCard } from '../lib/event-card'
import { mergeCalendarEvents, useFamilyAgenda } from '../davis/calendar'
import { SOURCES, sourceOf, useHiddenCalendars } from '../lib/calendar-sources'
import { useAppleCalendar } from '../apple/calendar'
import { eventOnDay } from '../lib/event-range'
import { CalendarDots, HeatMonth } from '../components/HeatMonth'
import { EventRow } from '../components/EventRow'
import { useCalendarView, selectCalendarDate, useCalendarLens } from '../lib/calendar-view'
import { liveEvents } from '../lib/events'
import { pagesInMonth } from '../lib/db'
import { dayOf, monthParts, monthOf, stepMonth } from '../lib/calendar'
import { isoDay, readableDay, clock } from '../lib/format'
import { JOURNAL_NOTEBOOK } from '../lib/model'
import { navigate, to } from '../lib/router'
import { useLive } from '../lib/useLive'
export function CalendarScreen({ notebook: _notebook }: { month?: string; notebook: string }) {
  const { month: shown, selected } = useCalendarView()
  const lens = useCalendarLens()
  const surface = useRef<HTMLElement>(null)
  const wheel = useRef({ last: 0, total: 0, moved: false }).current
  const touch = useRef<{x: number; y: number} | null>(null)
  const days = monthOf(shown)
  const from = days[0].iso, through = days[41].iso
  const pages = useLive(() => pagesInMonth(shown), [shown], []),
    localEvents = useLive(liveEvents, [], []),
    family = useFamilyAgenda(),
    hidden = useHiddenCalendars(),
    apple = useAppleCalendar(from, through),
    work = useWorkCalendar(from, through)
  const events = mergeCalendarEvents(localEvents, family, from, through, apple, work, hidden)
  const parts = monthParts(shown)
  const today = isoDay()
  const weekStart = shiftDate(selected, -new Date(selected + 'T12:00:00').getDay())
  const week = Array.from({ length: 7 }, (_, i) => shiftDate(weekStart, i))
  const go = (by: number) => {
    if (lens === 'week') {
      const next = shiftDate(selected, by * 7)
      selectCalendarDate(next)
      if (next.slice(0, 7) !== shown) navigate(to.calendar(next.slice(0, 7)))
    } else navigate(to.calendar(stepMonth(shown, by)))
  }
  // Trackpad momentum belongs to the same gesture until it goes quiet.
  useEffect(() => {
    const el = surface.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || Math.abs(e.deltaX) <= Math.abs(e.deltaY) * 1.4) return
      e.preventDefault()
      if (e.timeStamp - wheel.last > 220) { wheel.total = 0; wheel.moved = false }
      wheel.last = e.timeStamp
      if (wheel.moved) return
      wheel.total += e.deltaX * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? el.clientWidth : 1)
      if (Math.abs(wheel.total) >= 50) {
        wheel.moved = true
        go(wheel.total > 0 ? 1 : -1)
      }
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  })
  // Keep the sixth row only when the actual month needs it.
  const cells = days[35].inMonth ? days : days.slice(0, 35)
  const choose = (iso: string) => {
    selectCalendarDate(iso)
    if (iso.slice(0, 7) !== shown) navigate(to.calendar(iso.slice(0, 7)))
  }
  return (
    <div className="app month-app">
      <main ref={surface} className="month-screen scroll field-calendar" data-lens={lens}
        aria-label="Calendar" tabIndex={0} aria-keyshortcuts="PageUp PageDown Home"
        onKeyDown={(e) => {
          if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
          if (e.key === 'PageUp' || e.key === 'PageDown' || e.key === 'Home') {
            e.preventDefault()
            if (!e.repeat) e.key === 'Home' ? choose(today) : go(e.key === 'PageDown' ? 1 : -1)
          }
        }}
        onTouchStart={(e) => {
          const p = e.touches[0]
          touch.current = e.touches.length === 1 ? {x:p.clientX,y:p.clientY} : null
        }}
        onTouchCancel={() => { touch.current = null }}
        onTouchEnd={(e) => {
          const start = touch.current, p = e.changedTouches[0]
          touch.current = null
          if (!start || !p) return
          const dx = p.clientX - start.x, dy = p.clientY - start.y
          if (Math.abs(dx) >= 54 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1)
        }}>
        <header className="month-header">
          <div className="month-title">
            {/* The month's name is the switch: month ⇄ the selected day's agenda. */}
            <h1 id="desk-heading">
              <button
                className="month-toggle"
                onClick={() => navigate(to.day(selected))}
                title="Day agenda"
                aria-label={`${parts.month} ${parts.year} — open the day agenda`}
              >
                <StudyMonth name={parts.month} year={parts.year} />
              </button>
            </h1>
          </div>
          {/* Desktop mouse users retain explicit period navigation; touch users
              use the approved swipe interaction and keyboards use PageUp/Down. */}
          <div className="web-calendar-step" role="group" aria-label="Change calendar period">
            <button type="button" aria-label={lens === 'week' ? 'Previous week' : 'Previous month'} title={lens === 'week' ? 'Previous week' : 'Previous month'} onClick={() => go(-1)}><Icon name="back" /></button>
            <button type="button" aria-label={lens === 'week' ? 'Next week' : 'Next month'} title={lens === 'week' ? 'Next week' : 'Next month'} onClick={() => go(1)}><Icon name="forward" /></button>
          </div>
        </header>
        {lens === 'month' && <div className="month-desktop">
          <div className="month-weekdays">
            {['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map(
              (d) => (
                <span key={d}>{d.slice(0, 3)}</span>
              ),
            )}
          </div>
          <div className="month-cells">
            {cells.map((day) => {
              const daily = events.filter((e) => eventOnDay(e, day.iso))
              return (
                <section
                  key={day.iso}
                  className={`month-cell${!day.inMonth ? ' outside' : ''}${day.iso === selected ? ' selected' : ''}`}
                >
                  <div className="month-cell-head">
                    <button
                      className={day.iso === isoDay() ? 'today' : ''}
                      aria-label={day.iso}
                      aria-pressed={day.iso === selected}
                      aria-current={day.iso === today ? 'date' : undefined}
                      onClick={() => choose(day.iso)}
                    >
                      {day.date}
                    </button>
                  </div>
                  {/* Two and a count: three no longer fit a cell once the
                      pill has its lane. */}
                  {daily.slice(0, 2).map((e) => (
                    <button
                      key={e.id}
                      className={`month-event ${e.calendarTarget === 'Family' ? 'family' : ''}${e.externalSource === 'apple' ? ' apple' : ''}`}
                      onClick={() =>
                        e.externalSource
                          ? openEventCard(e)
                          : navigate(to.event(e.seriesId ?? e.id, e.occurrenceDate))
                      }
                    >
                      <strong><i aria-hidden="true" style={{ background: SOURCES[sourceOf(e)].color }} />{e.title}</strong>
                      <small>{clock(e.startTime) || 'All day'}</small>
                    </button>
                  ))}
                  {daily.length > 2 ? (
                    <button
                      className="month-overflow"
                      onClick={() => navigate(to.day(day.iso))}
                    >
                      {daily.length - 2} more
                    </button>
                  ) : null}
                </section>
              )
            })}
          </div>
        </div>}
        {lens === 'heat' && <div className="month-mobile">
          <HeatMonth
            month={shown}
            selected={selected}
            events={events}
            written={new Set(pages.filter((p) => p.notebook !== JOURNAL_NOTEBOOK).map(dayOf))}
            onPick={choose}
            onStep={(by) => navigate(to.calendar(stepMonth(shown, by)))}
          />
          <CalendarDots events={events} />
        </div>}
        {lens === 'week' && <div className="field-week" aria-label="Week schedule">
          {week.map((day) => {
            const daily = events.filter((e) => eventOnDay(e, day))
            const date = new Date(day + 'T12:00:00')
            return <section className="field-week-card" data-selected={day === selected} key={day}>
              <button type="button" className="field-week-date" aria-pressed={day === selected}
                aria-label={readableDay(day)} aria-current={day === today ? 'date' : undefined}
                onClick={() => choose(day)}>
                <span>{date.toLocaleDateString([], { weekday: 'short' })}</span><strong>{date.getDate()}</strong>
              </button>
              {daily.length ? daily.slice(0, 3).map(e => <EventRow key={e.id} event={e} />) : <p>No events</p>}
              {daily.length > 3 && <button type="button" className="field-week-more" onClick={() => navigate(to.day(day))}>{daily.length - 3} more</button>}
            </section>
          })}
        </div>}
        <section className="month-selected" role="region" aria-label="Selected day agenda">
          <h2>{selected === isoDay() ? <StudyToday /> : readableDay(selected)}</h2>
          {events
            .filter((e) => eventOnDay(e, selected))
            .map((e) => (
              <EventRow key={e.id} event={e} />
            ))}
          {/* The day's pages no longer follow its events here (October 13,
              third pass): the sheet is the day's schedule. They are a tap
              away on the day agenda, and the month's rings still mark them. */}
          {!events.some((e) => eventOnDay(e, selected)) && <p className="field-calendar-empty">No events</p>}
        </section>
      </main>
    </div>
  )
}
