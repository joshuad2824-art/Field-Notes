import { useWorkCalendar } from '../work-calendar/calendar'
import { TitleChevron } from '../components/NotebookSwitcher'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { eventOnDay } from '../lib/event-range'
import { shiftDate } from '../lib/event-recurrence'
import { mergeCalendarEvents, useFamilyAgenda } from '../davis/calendar'
import { useAppleCalendar } from '../apple/calendar'
import { livePages } from '../lib/db'
import { isoDay, readableDay } from '../lib/format'
import { dayOf, dayWord, weekNumber } from '../lib/calendar'
import { useWeather } from '../weather/store'
import { WeatherGlyph } from '../components/WeatherGlyph'
import { degrees } from '../weather/codes'
import { MONTH_DOCKED, MonthPanel } from '../components/MonthPanel'
import { navigate, to } from '../lib/router'
import { useLive } from '../lib/useLive'
import { PageRow } from '../components/PageRow'
import { EventRow } from '../components/EventRow'
import { SienaItemCard } from '../components/SienaItemCard'
import { BoardWeather } from '../components/BoardWeather'
import { selectCalendarDate } from '../lib/calendar-view'
import { useDismiss } from '../lib/dismiss'
import { useMediaQuery } from '../lib/media'
import { liveEvents } from '../lib/events'
import { allSienaItems } from '../lib/siena-items'
/* How far back the timeline reaches when it opens, before any scrolling. More
   is added above as the top comes near, the way Timepage keeps going. */
const BACK = 56
export function DayScreen({ iso }: { iso: string; notebook: string }) {
  const [detail, setDetail] = useState(false),
    [selected, setSelected] = useState(iso),
    [start, setStart] = useState(() => shiftDate(iso, -BACK)),
    [count, setCount] = useState(BACK + 28),
    [monthLabel, setMonthLabel] = useState(iso),
    /* The day the month opens on: today while today is on screen, otherwise
       the day a third of the way down — not the sliver of yesterday left at
       the very top, which opened November with December 1 in view. */
    [focusDay, setFocusDay] = useState(iso),
    [toToday, setToToday] = useState<'up' | 'down' | null>(null),
    [monthOpen, setMonthOpen] = useState(false),
    rail = useRef<HTMLDivElement>(null),
    /* The day at the top of the rail and how far its top sits from the
       rail's, kept so the view holds still while rows above it grow — events
       arriving, earlier weeks added. Safari has no scroll anchoring of its
       own, so this is the app's. */
    anchor = useRef<{ day: string; off: number } | null>({ day: iso, off: 0 }),
    settling = useRef(false)
  const today = isoDay()
  const pages = useLive(livePages, [], []),
    localEvents = useLive(liveEvents, [], []),
    items = useLive(allSienaItems, [], []),
    weather = useWeather(),
    family = useFamilyAgenda(),
    apple = useAppleCalendar(start, shiftDate(start, count - 1)),
    work = useWorkCalendar(start, shiftDate(start, count - 1))
  const days = Array.from({ length: count }, (_, i) => shiftDate(start, i)),
    events = mergeCalendarEvents(localEvents, family, start, days[days.length - 1], apple, work)
  const forecast = new Map((weather?.daily ?? []).map((d) => [d.date, d]))
  const reminders = (date: string) =>
    items.filter(
      (i) => i.type === 'reminder' && !i.completedAt && i.dueAt && isoDay(i.dueAt) === date,
    )
  /* A new day in the address starts the rail again around that day. */
  useEffect(() => {
    setStart(shiftDate(iso, -BACK))
    setCount(BACK + 28)
    setSelected(iso)
    anchor.current = { day: iso, off: 0 }
  }, [iso])
  const rowOf = (day: string) =>
    rail.current?.querySelector<HTMLElement>(`[data-day="${day}"]`) ?? null
  /* After every render: put the anchored day back where it was. */
  useLayoutEffect(() => {
    const el = rail.current,
      a = anchor.current
    if (!el || !a) return
    const row = rowOf(a.day)
    if (!row) return
    const delta = row.getBoundingClientRect().top - el.getBoundingClientRect().top - a.off
    if (Math.abs(delta) > 0.5) {
      settling.current = true
      el.scrollTop += delta
    }
  })
  useEffect(() => {
    const el = rail.current
    if (!el) return
    const look = () => {
      const top = el.getBoundingClientRect().top,
        bottom = el.getBoundingClientRect().bottom
      const rows = Array.from(el.querySelectorAll<HTMLElement>('[data-day]'))
      const first = rows.find((r) => r.getBoundingClientRect().bottom > top + 16)
      if (first?.dataset.day) setMonthLabel(first.dataset.day)
      const mark = rowOf(isoDay())
      const probe = top + (bottom - top) / 3
      const middle = rows.find((r) => r.getBoundingClientRect().bottom > probe)
      if (mark) {
        const r = mark.getBoundingClientRect()
        const offscreen = r.bottom < top + 8 || r.top > bottom - 96
        setToToday(r.bottom < top + 8 ? 'up' : r.top > bottom - 96 ? 'down' : null)
        setFocusDay(!offscreen ? isoDay() : (middle?.dataset.day ?? iso))
      } else {
        if (middle?.dataset.day) setFocusDay(middle.dataset.day)
      }
      if (!mark && first?.dataset.day) {
        setToToday(first.dataset.day > isoDay() ? 'up' : 'down')
      }
      return { top, first }
    }
    const scroll = () => {
      const { top, first } = look()
      if (settling.current) {
        settling.current = false
        return
      }
      if (first?.dataset.day)
        anchor.current = { day: first.dataset.day, off: first.getBoundingClientRect().top - top }
      if (el.scrollHeight - el.scrollTop - el.clientHeight < 400) setCount((n) => n + 14)
      if (el.scrollTop < 400) {
        setStart((s) => shiftDate(s, -14))
        setCount((n) => n + 14)
      }
    }
    el.addEventListener('scroll', scroll, { passive: true })
    const settle = window.setTimeout(look, 300)
    return () => {
      el.removeEventListener('scroll', scroll)
      window.clearTimeout(settle)
    }
  }, [])
  /* From the month panel: bring the day into the rail if it is not loaded,
     pin it to the top, and show it in the sheet. */
  const goTo = (day: string) => {
    setMonthOpen(false)
    const end = shiftDate(start, count - 1)
    if (day < start) {
      setStart(shiftDate(day, -14))
      setCount((n) => n + Math.round((new Date(start).getTime() - new Date(day).getTime()) / 86400000) + 14)
    } else if (day > end) {
      setCount((n) => n + Math.round((new Date(day).getTime() - new Date(end).getTime()) / 86400000) + 28)
    }
    anchor.current = { day, off: 0 }
    setSelected(day)
    selectCalendarDate(day)
  }
  /* A swipe to the right on the timeline brings the month in, as Timepage
     does. Horizontal, deliberate, and never mistaken for a scroll. */
  const swipe = useRef<{ x: number; y: number; t: number } | null>(null)
  const backToToday = () => {
    const el = rail.current,
      row = rowOf(isoDay())
    if (el && row) {
      el.scrollTo({
        top: el.scrollTop + row.getBoundingClientRect().top - el.getBoundingClientRect().top,
        behavior: 'smooth',
      })
    } else navigate(to.day(isoDay()))
  }
  /* The pill's + adds on the day being looked at. */
  const choose = (day: string) => {
    setSelected(day)
    setDetail(true)
    selectCalendarDate(day)
  }
  const phone = useMediaQuery('(max-width: 819px)'),
    docked = useMediaQuery(MONTH_DOCKED)
  useDismiss(detail && phone, () => setDetail(false))
  const date = new Date(selected + 'T12:00:00')
  return (
    <div className="app agenda-app">
      <main className={`agenda-layout${monthOpen && !docked ? ' month-open' : ''}${docked ? ' is-docked' : ''}`}>
        <MonthPanel
          docked={docked}
          open={monthOpen}
          around={focusDay}
          onClose={() => setMonthOpen(false)}
          onGo={goTo}
        />
        {monthOpen && !docked ? (
          <button
            className="month-panel-scrim"
            aria-label="Close the month"
            tabIndex={-1}
            onClick={() => setMonthOpen(false)}
          />
        ) : null}
        <div
          className="agenda-month-label"
          role="button"
          tabIndex={0}
          onClick={() => setMonthOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              setMonthOpen(true)
            }
          }}
          aria-label="Open the month"
          title="Open the month"
        >
          <span>{monthLabel.slice(0, 4)}</span>{' '}
          {new Date(monthLabel + 'T12:00:00').toLocaleDateString([], { month: 'long' })}
        </div>
        <div
          className="agenda-days scroll"
          ref={rail}
          onTouchStart={(e) =>
            (swipe.current = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() })
          }
          onTouchEnd={(e) => {
            const s = swipe.current
            swipe.current = null
            if (!s) return
            const dx = e.changedTouches[0].clientX - s.x,
              dy = e.changedTouches[0].clientY - s.y
            if (!docked && dx > 60 && Math.abs(dx) > Math.abs(dy) * 1.6 && Date.now() - s.t < 700)
              setMonthOpen(true)
          }}
        >
          {days.map((day) => {
            const daily = events.filter((e) => eventOnDay(e, day)),
              rs = reminders(day)
            return (
              <section
                key={day}
                data-day={day}
                className={`agenda-day${!daily.length && !rs.length ? ' is-empty' : ''}${day === today ? ' is-today' : ''}${day < today ? ' is-past' : ''}${new Date(day + 'T12:00:00').getDay() === 0 ? ' week-start' : ''}`}
              >
                {new Date(day + 'T12:00:00').getDay() === 0 ? (
                  <span className="agenda-week" aria-label={`Week ${weekNumber(day)}`}>
                    {weekNumber(day)}
                  </span>
                ) : null}
                <div className="agenda-date">
                  <button
                    className={day === isoDay() ? 'today' : ''}
                    onClick={() => choose(day)}
                    aria-label={readableDay(day)}
                  >
                    <span>
                      {new Date(day + 'T12:00:00').toLocaleDateString([], { weekday: 'short' })}
                    </span>
                    <strong>{Number(day.slice(-2))}</strong>
                  </button>
                </div>
                <div
                  className="agenda-band"
                  /* On a wide screen a day's events stay together beside its
                     date: one column down, and a second only past four. */
                  style={{
                    ['--rows' as string]:
                      daily.length + rs.length > 4
                        ? Math.ceil((daily.length + rs.length) / 2)
                        : Math.max(1, daily.length + rs.length),
                  }}
                >
                  {daily.map((e) => (
                    <EventRow key={e.id} event={e} />
                  ))}
                  {rs.map((i) => (
                    <button
                      className="agenda-reminder"
                      key={i.id}
                      onClick={() => navigate(to.fromSiena())}
                    >
                      <strong>{i.title ?? i.body}</strong>
                      <small>Reminder</small>
                    </button>
                  ))}
                </div>
                {forecast.get(day) ? (
                  <div
                    className="agenda-sky"
                    role="img"
                    aria-label={`High ${degrees(forecast.get(day)!.high)}`}
                  >
                    <WeatherGlyph code={forecast.get(day)!.code} isDay />
                    <span>{degrees(forecast.get(day)!.high)}</span>
                  </div>
                ) : null}
              </section>
            )
          })}
        </div>
        {toToday ? (
          <button
            className={`agenda-to-today ${toToday}`}
            onClick={backToToday}
            aria-label="Back to today"
            title="Back to today"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 14.5 12 8.5l6 6" />
            </svg>
          </button>
        ) : null}
        <aside className={`agenda-sheet scroll${detail ? ' is-open' : ''}`}>
          <header>
            <h1 id="desk-heading">
              <button
                className="agenda-day-heading"
                onClick={() => navigate(to.calendar(selected.slice(0, 7)))}
                title={`Open ${date.toLocaleDateString([], { month: 'long', year: 'numeric' })}`}
              >
                {dayWord(selected, today)}
                <TitleChevron />
              </button>
            </h1>
            <p>
              {selected === today || Math.abs(new Date(selected + 'T12:00:00').getTime() - new Date(today + 'T12:00:00').getTime()) <= 86400000
                ? `${date.toLocaleDateString([], { weekday: 'long' })}, `
                : ''}
              {date.toLocaleDateString([], { day: 'numeric', month: 'long' })} · Week {weekNumber(selected)}
            </p>
          </header>
          <h2>Schedule</h2>
          <section>
            {events
              .filter((e) => eventOnDay(e, selected))
              .map((e) => (
                <EventRow key={e.id} event={e} />
              ))}
            {!events.some((e) => eventOnDay(e, selected)) ? (
              <p>Nothing on the calendar.</p>
            ) : null}
          </section>
          <h2>Weather</h2>
          <BoardWeather compact />
          <h2>Remember</h2>
          <section>
            {reminders(selected).map((i) => (
              <SienaItemCard key={i.id} item={i} />
            ))}
            {!reminders(selected).length ? <p>Nothing due on this day.</p> : null}
          </section>
          <h2>Written today</h2>
          <section className="agenda-written">
            {pages
              .filter((p) => dayOf(p) === selected)
              .map((p) => (
                <PageRow key={p.id} page={p} showNotebook />
              ))}
            {!pages.some((p) => dayOf(p) === selected) ? (
              <button onClick={() => navigate(to.today())}>Open today's page</button>
            ) : null}
          </section>
        </aside>
      </main>
    </div>
  )
}
