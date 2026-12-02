import { readableDay, clock } from '../lib/format'
import type { CalendarEvent } from '../davis/calendar'
import { navigate, to } from '../lib/router'
import { openEventCard } from '../lib/event-card'

/* What a tap on an event does anywhere: a read-only event raises its card,
   one of Field Notes' own opens its page. */
export function openEvent(event: CalendarEvent) {
  if (event.externalSource) openEventCard(event)
  else navigate(to.event(event.seriesId ?? event.id, event.occurrenceDate))
}

/* No line under the title saying where an event came from (October 13,
   third pass): the bar's colour already says it, and the line only made
   every event taller. The source and its read-only state stay in the row's
   accessible name. */
export function EventRow({ event }: { event: CalendarEvent }) {
  /* Davis at Home is read only too: its row raises the card, and the card
     carries the link into Davis (December 2026 — it used to leave the app). */
  if (event.externalSource === 'davis') return <button className="event-row event-row-davis" onClick={() => openEventCard(event)} aria-label={`${event.title} — Davis calendar, read only${event.stale ? ', awaiting refresh' : ''}`}>
    <span className="event-row-time">{event.endDate && event.endDate > event.date ? 'Multi-day' : (clock(event.startTime) ? `${clock(event.startTime)}${event.endTime ? ` → ${clock(event.endTime)}` : ''}` : 'All day')}</span>
    <span className="event-row-main"><span className="event-row-title">{event.title}</span>{event.endDate ? <span className="event-row-place">{readableDay(event.date)} – {readableDay(event.endDate)}</span> : null}{event.location ? <span className="event-row-place">{event.location}</span> : null}</span>
  </button>
  /* Apple Calendar and St. John are read only: nothing here opens an editor,
     and nothing becomes a note — a tap raises the event's card (December
     2026; the row used to be plain text and a tap did nothing). */
  if (event.externalSource === 'apple' || event.externalSource === 'work') return <button className="event-row event-row-apple" onClick={() => openEventCard(event)} aria-label={`${event.title} — ${event.externalSource === 'work' ? 'Work' : 'Apple'} Calendar, read only${event.stale ? ', awaiting refresh' : ''}`}>
    <span className="event-row-time">{event.endDate && event.endDate > event.date ? 'Multi-day' : (clock(event.startTime) ? `${clock(event.startTime)}${event.endTime ? ` → ${clock(event.endTime)}` : ''}` : 'All day')}</span>
    <span className="event-row-main"><span className="event-row-title">{event.title}</span>{event.endDate ? <span className="event-row-place">{readableDay(event.date)} – {readableDay(event.endDate)}</span> : null}{event.location ? <span className="event-row-place">{event.location}</span> : null}</span>
  </button>
  return (
    <button className={`event-row${event.calendarTarget === 'Family' ? ' event-row-family' : ''}`} onClick={() => navigate(to.event(event.seriesId ?? event.id, event.occurrenceDate))}>
      <span className="event-row-time">{event.endDate && event.endDate > event.date ? 'Multi-day' : (clock(event.startTime) ? `${clock(event.startTime)}${event.endTime ? ` → ${clock(event.endTime)}` : ''}` : 'All day')}</span>
      <span className="event-row-main">
        <span className="event-row-title">{event.title}</span>
        {event.endDate ? <span className="event-row-place">{readableDay(event.date)} – {readableDay(event.endDate)}</span> : null}
        {event.location ? <span className="event-row-place">{event.location}</span> : null}
      </span>
    </button>
  )
}
