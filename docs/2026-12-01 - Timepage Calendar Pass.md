# December 1 — the calendar, after Timepage

Joshua recorded nine minutes of Timepage, his favourite calendar, and asked
how Field Notes could look and feel more like it. He approved the first pass:
one colour, one heading voice, and the timeline's rows. The Today board, the
notebooks and the pages are untouched.

## What changed

- **One colour for the calendar.** The timeline, the month and the day sheet
  are drawn in a single hue at a few depths. Settings → Colors → **Calendar
  color** picks it from the sixteen cover colours (Timber teal by default), or
  **Follow notebook** for the old behaviour. Stored in the device's settings
  (`calendarColor`), so each device is set once. `ApprovedFrame` applies it on
  the calendar, day and event routes only.
- **One heading voice.** Archivo's variable cut with its width axis is vendored
  as `Archivo Wide` (`public/fonts/archivo-wide-*.woff2`, OFL, from
  `@fontsource-variable/archivo`). Calendar headings are set at 125% width,
  weight 300; labels are small spaced capitals in the same face. The pill keeps
  Oswald because it is shared by every room.
- **The timeline's rows** (`DayScreen.tsx`):
  - the week number sits on the divider above each Sunday (North American
    numbering: week 1 holds January 1 — `weekNumber` in `lib/calendar.ts`);
  - the month runs up the edge as "2026 October", the year quieter;
  - every other day is a shade deeper; today is a filled circle;
  - each day with a forecast shows its sky and high on the right (the forecast
    now asks for 14 days instead of 7);
  - past days step back to half strength;
  - the timeline opens on the day asked for with eight weeks loaded above it,
    and keeps adding two weeks at either end as you near it;
  - a round chevron above the pill appears when today is off screen, pointing
    the way, and scrolls back to it.
- **The day sheet** is headed Today / Tomorrow / Yesterday / the weekday, with
  "Tuesday, December 1 · Week 49" beneath.

## Scroll anchoring

Safari has no CSS scroll anchoring, so the timeline keeps its own: the day at
the top of the rail and its offset are remembered on every scroll, and after
every render the rail is moved back so that day sits where it was. That is
what lets weeks be added above, and events arrive for days above, without the
view jumping. `overflow-anchor: none` keeps Chrome from doing it twice.

## Tests

- `tests/redesign.mjs`, `tests/pdf-adjustments.mjs`: tap today's date rather
  than the first one (the first row is now eight weeks back).
- `tests/controls-review.mjs`: picks today + 3 by its `data-day`.
- Passing: `controls-review` (all six widths), `redesign`, `no-scrollbars`,
  typecheck, build. `mobile-tablet` fails on unchanged `main` too (icons count).

## Next, from the same study

Swipe from the timeline to a month whose days are shaded by how full they are,
with calendar filters; then the week view with plain names ("Next Week",
"2 Weeks From Now"), the event detail rows and countdown, and creating events
with a time ruler.
