import { useRef } from 'react'
import { closeEventCard, countdown, useEventCard } from '../lib/event-card'
import { SOURCES, sourceOf } from '../lib/calendar-sources'
import { DAVIS_SOURCE_URL } from '../davis/wire'
import { clock, readableDay } from '../lib/format'
import { useDismiss } from '../lib/dismiss'
import { useWeather } from '../weather/store'
import { WeatherGlyph } from './WeatherGlyph'
import { conditionWord, degrees } from '../weather/codes'

/* The card a tapped event raises: Timepage's event view, for the calendars
   Field Notes can only read. Title and time large and centred, the calendar
   it came from, the place (a tap opens Maps), the day's weather when the
   forecast reaches it, the note, and how long until it starts. A sheet from
   the foot on a phone; a card in the middle of the screen anywhere wider. */
export function EventCard() {
  const event = useEventCard()
  const weather = useWeather()
  const close = useRef(closeEventCard)
  useDismiss(!!event, close.current)
  if (!event) return null
  const source = SOURCES[sourceOf(event)]
  const sky = weather?.daily.find((d) => d.date === event.date)
  const multi = event.endDate && event.endDate > event.date
  const time = multi
    ? `${readableDay(event.date)} – ${readableDay(event.endDate!)}`
    : event.startTime
      ? `${clock(event.startTime)}${event.endTime ? ` → ${clock(event.endTime)}` : ''}`
      : 'All day'
  return (
    <div className="event-card-scrim" onClick={closeEventCard}>
      <section
        className="event-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="event-card-title"
        onClick={(e) => e.stopPropagation()}
        style={{ ['--event-color' as string]: source.color }}
      >
        <button className="event-card-close" onClick={closeEventCard} aria-label="Close" title="Close">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
        <p className="event-card-source">
          <i aria-hidden="true" />
          {source.name}
        </p>
        <h2 id="event-card-title">{event.title}</h2>
        <p className="event-card-time">{time}</p>
        {!multi ? (
          <p className="event-card-day">
            {new Date(event.date + 'T12:00:00').toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })}
          </p>
        ) : null}
        {sky ? (
          <div className="event-card-sky" aria-label={`${conditionWord(sky.code)}, high ${degrees(sky.high)}, low ${degrees(sky.low)}`}>
            <WeatherGlyph code={sky.code} isDay />
            <span>
              {degrees(sky.low)} – {degrees(sky.high)} · {conditionWord(sky.code)}
            </span>
          </div>
        ) : null}
        <dl className="event-card-rows">
          {event.location ? (
            <div>
              <dt>Location</dt>
              <dd>
                <a
                  href={`https://maps.apple.com/?q=${encodeURIComponent(event.location)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {event.location}
                </a>
              </dd>
            </div>
          ) : null}
          {event.note ? (
            <div>
              <dt>Notes</dt>
              <dd className="event-card-note">{event.note}</dd>
            </div>
          ) : null}
          <div>
            <dt>Calendar</dt>
            <dd>{source.name} · read only</dd>
          </div>
        </dl>
        <p className="event-card-countdown">
          <span>Countdown</span>
          <strong>{countdown(event)}</strong>
        </p>
        {event.externalSource === 'davis' ? (
          <a className="event-card-open" href={DAVIS_SOURCE_URL} target="_blank" rel="noopener noreferrer">
            Open in Davis at Home
          </a>
        ) : null}
      </section>
    </div>
  )
}
