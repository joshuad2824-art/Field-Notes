import { setShowWorkPlaceholders, useShowWorkPlaceholders } from '../work-calendar/visibility'
import { SOURCE_ORDER, SOURCES, setCalendarShown, useHiddenCalendars } from '../lib/calendar-sources'

/* Settings → Calendar: each calendar the app reads, on or off. Off takes it
   out of the calendar, the agenda, the day, Today and the widgets at once.
   The dot is the bar's own colour, filled while the calendar is shown and a
   ring while it isn't, as the month's calendar dots draw a pick. */
export function CalendarToggles() {
  const hidden = useHiddenCalendars()
  const showPlaceholders = useShowWorkPlaceholders()
  return (
    <div className="calendar-shown">
      <h2 id="calendar-shown-title">Calendars</h2>
      <div className="calendar-shown-list" role="group" aria-labelledby="calendar-shown-title">
        {SOURCE_ORDER.map((k) => {
          const on = !hidden.includes(k)
          return (
            <button
              key={k}
              type="button"
              role="switch"
              aria-checked={on}
              className="calendar-shown-row"
              style={{ ['--dot' as string]: SOURCES[k].color }}
              onClick={() => setCalendarShown(k, !on)}
            >
              <span className="calendar-shown-dot" aria-hidden="true" />
              <span className="calendar-shown-name">{SOURCES[k].name}</span>
              <span className="calendar-shown-switch" aria-hidden="true" />
            </button>
          )
        })}
        <button
          type="button"
          role="switch"
          aria-checked={showPlaceholders}
          className="calendar-shown-row"
          style={{ ['--dot' as string]: SOURCES.work.color }}
          onClick={() => setShowWorkPlaceholders(!showPlaceholders)}
        >
          <span className="calendar-shown-dot" aria-hidden="true" />
          <span className="calendar-shown-name">Work placeholders</span>
          <span className="calendar-shown-switch" aria-hidden="true" />
        </button>
      </div>
      <p className="davis-status">Show work events marked as placeholders in the source calendar. This only changes Field Notes.</p>
    </div>
  )
}
