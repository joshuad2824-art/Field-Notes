import { useEffect, useState } from 'react'
import type { CalendarEvent } from '../davis/calendar'
import type { Page, SienaItem } from '../lib/model'
import type { DailyForecast, Unit } from '../weather/open-meteo'
import { dayOf, dayWord, weekNumber } from '../lib/calendar'
import { clock } from '../lib/format'
import { navigate, to } from '../lib/router'
import { SOURCES, sourceOf } from '../lib/calendar-sources'
import { conditionWord, degrees } from '../weather/codes'
import { usePlace } from '../weather/place'
import { WeatherGlyph } from './WeatherGlyph'
import { EventRow, openEvent } from './EventRow'
import { PageRow } from './PageRow'
import { SienaItemCard } from './SienaItemCard'
import { TitleChevron } from './NotebookSwitcher'

/* One day, whole — Timepage's day page (December 2026). The heading and the
   week; the day's all-day events as tiles; the timed ones as a list, or laid
   on the hours; what was written on this date in other years; the day's
   weather in full; what is due; what was written.

   On a phone it is a page of its own over the timeline. On a tablet and a
   desk it is the column beside the timeline, which was always the day. */

interface Props {
  day: string
  today: string
  events: CalendarEvent[]
  reminders: SienaItem[]
  pages: Page[]
  forecast?: DailyForecast
  unit: Unit
}

const HOURS_KEY = 'field-notes.day-hours'
const HOUR = 44

function minutes(hhmm?: string): number | null {
  if (!hhmm || !/^\d{2}:\d{2}$/.test(hhmm)) return null
  return Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3))
}

/* All day is anything without a time of its own, and anything that runs
   across more than one day. */
export function isAllDay(e: CalendarEvent): boolean {
  return minutes(e.startTime) === null || (!!e.endDate && e.endDate > e.date)
}

const COMPASS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW']

export function DayPage({ day, today, events, reminders, pages, forecast, unit }: Props) {
  const date = new Date(day + 'T12:00:00')
  const allDay = events.filter(isAllDay),
    timed = events.filter((e) => !isAllDay(e))
  const [hours, setHours] = useState(() => {
    try {
      return localStorage.getItem(HOURS_KEY) === '1'
    } catch {
      return false
    }
  })
  const toggleHours = () =>
    setHours((on) => {
      try {
        localStorage.setItem(HOURS_KEY, on ? '0' : '1')
      } catch {
        /* a preference that will not save is still a preference for now */
      }
      return !on
    })
  /* Other years, same date: the archive surfacing on its own, quietly. */
  const earlier = pages
    .filter((p) => {
      const d = dayOf(p)
      return d < day && d.slice(5) === day.slice(5)
    })
    .sort((a, b) => dayOf(b).localeCompare(dayOf(a)))
  const written = pages.filter((p) => dayOf(p) === day)
  const near = Math.abs(date.getTime() - new Date(today + 'T12:00:00').getTime()) <= 86400000
  return (
    <>
      <header className="day-page-head">
        <h1 id="desk-heading">
          <button
            className="agenda-day-heading"
            onClick={() => navigate(to.calendar(day.slice(0, 7)))}
            title={`Open ${date.toLocaleDateString([], { month: 'long', year: 'numeric' })}`}
          >
            {dayWord(day, today)}
            <TitleChevron />
          </button>
        </h1>
        <p>
          {near ? `${date.toLocaleDateString([], { weekday: 'long' })}, ` : ''}
          {date.toLocaleDateString([], { day: 'numeric', month: 'long' })}
          {day.slice(0, 4) !== today.slice(0, 4) ? ` ${day.slice(0, 4)}` : ''} · Week {weekNumber(day)}
        </p>
      </header>

      {allDay.length ? (
        <>
          <h2>All day</h2>
          <section className="day-tiles">
            {allDay.map((e) => (
              <button
                key={e.id}
                className="day-tile"
                style={{ ['--bar' as string]: SOURCES[sourceOf(e)].color }}
                onClick={() => openEvent(e)}
                aria-label={`${e.title} — ${SOURCES[sourceOf(e)].name}${e.externalSource ? ', read only' : ''}`}
              >
                <span className="day-tile-title">{e.title}</span>
                {e.location ? <span className="day-tile-place">{e.location}</span> : null}
              </button>
            ))}
          </section>
        </>
      ) : null}

      <div className="day-page-label">
        <h2>Schedule</h2>
        <button
          className={`day-hours-toggle${hours ? ' is-on' : ''}`}
          aria-pressed={hours}
          aria-label="Lay the schedule on the hours"
          title="Lay the schedule on the hours"
          onClick={toggleHours}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="8.5" />
            <path d="M12 7.5V12l3 2" />
          </svg>
        </button>
      </div>
      {hours ? (
        <Hours day={day} today={today} events={timed} />
      ) : (
        <section>
          {timed.map((e) => (
            <EventRow key={e.id} event={e} />
          ))}
          {!timed.length ? <p>{allDay.length ? 'Nothing at a set time.' : 'Nothing on the calendar.'}</p> : null}
        </section>
      )}

      {earlier.length ? (
        <>
          <h2>On this day</h2>
          <section className="day-earlier">
            {earlier.map((p) => {
              const years = Number(day.slice(0, 4)) - Number(dayOf(p).slice(0, 4))
              return (
                <div key={p.id} className="day-earlier-row">
                  <span className="day-earlier-year">
                    {dayOf(p).slice(0, 4)} · {years === 1 ? 'a year ago' : `${years} years ago`}
                  </span>
                  <PageRow page={p} showNotebook />
                </div>
              )
            })}
          </section>
        </>
      ) : null}

      {forecast ? (
        <>
          <h2>Weather</h2>
          <DayWeather forecast={forecast} unit={unit} />
        </>
      ) : null}

      <h2>Remember</h2>
      <section>
        {reminders.map((i) => (
          <SienaItemCard key={i.id} item={i} />
        ))}
        {!reminders.length ? <p>Nothing due on this day.</p> : null}
      </section>

      {written.length || day === today ? (
        <>
          <h2>{day === today ? 'Written today' : 'Written'}</h2>
          <section className="agenda-written">
            {written.map((p) => (
              <PageRow key={p.id} page={p} showNotebook />
            ))}
            {!written.length ? <button onClick={() => navigate(to.today())}>Open today's page</button> : null}
          </section>
        </>
      ) : null}
    </>
  )
}

/* The schedule laid on the hours: a ruler from early morning (or the first
   event, if it is earlier) to evening (or the last), each event a block as
   long as it lasts, side by side where they overlap. */
function Hours({ day, today, events }: { day: string; today: string; events: CalendarEvent[] }) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    if (day !== today) return
    const t = window.setInterval(() => setNow(new Date()), 60_000)
    return () => window.clearInterval(t)
  }, [day, today])
  const spans = events
    .map((e) => {
      const start = minutes(e.startTime)!
      const end = Math.max(start + 30, minutes(e.endTime) ?? start + 60)
      return { e, start, end, lane: 0, lanes: 1 }
    })
    .sort((a, b) => a.start - b.start || b.end - a.end)
  /* Lanes: each event takes the first lane free at its start; a cluster of
     events that touch shares the widest count. */
  let cluster: typeof spans = [],
    reach = -1
  const close = () => {
    const n = Math.max(1, ...cluster.map((s) => s.lane + 1))
    cluster.forEach((s) => (s.lanes = n))
    cluster = []
  }
  for (const s of spans) {
    if (s.start >= reach) close()
    const used = new Set(cluster.filter((c) => c.end > s.start).map((c) => c.lane))
    let lane = 0
    while (used.has(lane)) lane++
    s.lane = lane
    cluster.push(s)
    reach = Math.max(reach, s.end)
  }
  close()
  const first = Math.min(7, ...spans.map((s) => Math.floor(s.start / 60))),
    last = Math.min(24, Math.max(21, ...spans.map((s) => Math.ceil(s.end / 60))))
  const ticks = Array.from({ length: last - first + 1 }, (_, i) => first + i)
  const at = (m: number) => ((m - first * 60) / 60) * HOUR
  const nowMin = now.getHours() * 60 + now.getMinutes()
  return (
    <section className="day-hours" style={{ height: (last - first) * HOUR + 28 }}>
      {ticks.map((h) => (
        <div key={h} className="day-hour" style={{ top: at(h * 60) }}>
          <span>{h === 24 ? '' : clock(`${String(h).padStart(2, '0')}:00`)}</span>
        </div>
      ))}
      {day === today && nowMin >= first * 60 && nowMin <= last * 60 ? (
        <div className="day-now" style={{ top: at(nowMin) }} aria-hidden="true" />
      ) : null}
      {spans.map(({ e, start, end, lane, lanes }) => (
        <button
          key={e.id}
          className={`day-block${end - start < 50 ? ' is-short' : ''}`}
          style={{
            top: at(start),
            height: Math.max(22, at(end) - at(start) - 2),
            ['--lane' as string]: lane,
            ['--lanes' as string]: lanes,
            ['--bar' as string]: SOURCES[sourceOf(e)].color,
          }}
          onClick={() => openEvent(e)}
          aria-label={`${e.title}, ${clock(e.startTime)}${e.endTime ? ` to ${clock(e.endTime)}` : ''}`}
        >
          <strong>{e.title}</strong>
          <small>
            {clock(e.startTime)}
            {e.endTime && end - start >= 50 ? ` – ${clock(e.endTime)}` : ''}
          </small>
        </button>
      ))}
    </section>
  )
}

function DayWeather({ forecast, unit }: { forecast: DailyForecast; unit: Unit }) {
  const place = usePlace()
  const stats: [string, string][] = []
  if (forecast.rainChance !== undefined) stats.push(['Precipitation', `${Math.round(forecast.rainChance)}%`])
  if (forecast.humidityLow !== undefined && forecast.humidityHigh !== undefined)
    stats.push(['Humidity', `${Math.round(forecast.humidityLow)}–${Math.round(forecast.humidityHigh)}%`])
  if (forecast.sunrise) stats.push(['Sunrise', clock(forecast.sunrise)])
  if (forecast.sunset) stats.push(['Sunset', clock(forecast.sunset)])
  if (forecast.uv !== undefined) stats.push(['UV index', String(Math.round(forecast.uv))])
  if (forecast.wind !== undefined)
    stats.push([
      'Wind',
      `${Math.round(forecast.wind)} ${unit === 'F' ? 'mph' : 'km/h'}${
        forecast.windFrom !== undefined ? ` ${COMPASS[Math.round(forecast.windFrom / 22.5) % 16]}` : ''
      }`,
    ])
  return (
    <section className="day-weather">
      <div className="day-weather-top">
        <WeatherGlyph code={forecast.code} isDay />
        <div>
          <strong>
            {degrees(forecast.high)} <span>/ {degrees(forecast.low)}</span>
          </strong>
          <span>{conditionWord(forecast.code)}</span>
          {place?.label ? <span className="day-weather-place">{place.label.split(',')[0]}</span> : null}
        </div>
      </div>
      {stats.length ? (
        <dl>
          {stats.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      ) : null}
    </section>
  )
}
