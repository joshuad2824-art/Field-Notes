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

---

## Second pass (same evening) — the month beside the timeline

Joshua asked for the next step: Timepage's month that slides in from the
timeline.

- **Swipe right on the timeline** (a deliberate horizontal swipe, under 0.7 s,
  more than 60 px and well wider than it is tall) or **tap the month written up
  its edge** (Enter or Space from the keyboard). The month slides in from the
  left and pushes the timeline over, so a strip of it still shows. A swipe back
  to the left, a tap on the strip, or Escape closes it.
- **The heat month** (`components/HeatMonth.tsx`): each day a circle, filled
  deeper the fuller the day is — one, two, three or more events. Today is the
  white circle; the picked day has a ring; a small dot under the number means
  something was written that day (the old month's ring, moved).
- **Calendar dots** at the foot: All, then each calendar with events that
  month — Joshua, Family, Davis at Home, Apple Calendar, St. John — in the
  colours their bars already wear (`lib/calendar-sources.ts`). Picking one
  shades the month by that calendar alone: a ring for one event, a half fill
  for two, a full fill for three or more. Remembered on the device; it never
  changes what the timeline lists.
- **Picking a day** lists it under the month. Tapping it again, or tapping its
  heading, takes the timeline to that day — loading earlier or later weeks if
  it is outside what is loaded — and shows it in the day sheet.
- **The phone's calendar screen** uses the same heat month and dots in place of
  the old small month.

Tests: `event-ranges` and `event-recurrence` find the day's row by its
`data-day` (the first row has been eight weeks back since the first pass, and
both suites had been reading the first row); the heat month's markers are
counted by `data-heat`. `controls-review` allows the month's repeated buttons.
Passing: `controls-review` (six widths), `redesign`, `event-ranges`,
`event-recurrence`, `no-scrollbars`, typecheck, build.

---

## Third pass (same evening) — the calendar on a big screen

Joshua recorded Timepage and Field Notes side by side, full screen on his
32-inch monitor, and asked for the two changes that matter most there. He wants
the iPad to work the same way.

- **The month stays docked on the left** (`MonthPanel` with `docked`), as
  Timepage's Mac sidebar does: the timeline / month grid switch, the year with
  ‹ ›, the twelve months as chips (the one shown filled, the current one
  brighter), the month's name, the shaded month, and the calendar dots. One tap
  on a day takes the timeline there; the day sheet shows it. The month follows
  the timeline as it scrolls. The sideways month label on the edge is hidden
  while docked, and the swipe does nothing.
- **Where it docks** (`MONTH_DOCKED`): 1000 px and wider — desks and the iPad
  on its side (1133) — and 700–819 px, the iPad mini upright (744). Between 820
  and 999 (a larger iPad upright) the day sheet already takes a column, and a
  third would leave the timeline too narrow, so the month slides in there as on
  a phone. The sheet is 360 px between 1000 and 1199 to leave the timeline room.
- **A day's events stay together beside its date**, at the top of the row,
  from 820 px up: one column down, and a second column right beside it only
  past four items (`--rows`). They used to be spread over two halves of the
  whole width — 800 px apart on the monitor — and centred in the row while the
  date sat at its top.
- On the iPad mini upright, docked, a busy day shows every event rather than
  folding to "N more", because there is room.

Not in this pass, and next if wanted: the month grid page's sidebar (the
twelve months as a list), date numbers in the top-right corner with "Jan 1"
on each month's first day, and as many events per cell as fit.

---

## Fourth pass (same night) — the phone, and tapping an event

From Joshua's iPhone recordings of Timepage and Field Notes side by side. The
gap was mostly the St. John feed: Timepage shows only personal calendars, so
its days are lighter, and Field Notes' busy days were where it looked worst.

- **Every event on a busy day is listed**, on the phone as everywhere else.
  The fold to the first event and "5 more · a run of titles" is gone (the
  `crowded` class and the `agenda-more` button with it). Rows grow, as
  Timepage's do.
- **The month opens on the right day.** It used to take the day at the very
  top of the timeline, so with a sliver of November 30 above December 1 it
  opened on November and said "Yesterday — nothing on the calendar". It opens
  on today while today is on screen, otherwise on the day a third of the way
  down (`focusDay` in `DayScreen`). The docked sidebar follows the same day.
- **Shading in wider steps.** With every calendar counted: one or two events
  light, three or four medium, five or more full — so a month of recurring
  work meetings no longer reads as one solid shade. One calendar alone still
  counts one, two, three or more.
- **Swipe up or down on the month's days** to step a month, in the panel, the
  docked sidebar and the phone's calendar screen (`onStep`, `touch-action:
  pan-x` on the grid).
- **A tapped read-only event raises its card** (`EventCard`, `lib/event-card.ts`),
  as Timepage's does. Apple Calendar and St. John rows used to be plain text
  and did nothing; Davis rows left the app. The card shows the calendar with
  its colour, the title and time large and centred, the full date, the day's
  weather when the forecast reaches it, the place (a tap opens Maps), the note,
  the calendar again as "read only", and a countdown — "In 3 days", "2 hours
  ago", "Now" (an event with a start and no end counts as an hour). Davis
  events carry "Open in Davis at Home". A sheet from the foot on a phone, a
  card in the middle wider; the scrim, the ×, Escape and any navigation close
  it. Field Notes' own events still open their full page. The month grid's
  chips for read-only events raise the card too, instead of jumping to the day.

---

## Fifth pass (December 1, late) — the day, whole

From Joshua's screenshots of Timepage's day page, and his note that the phone
had no place to open a single day in full. `src/components/DayPage.tsx` is the
day; `DayScreen` renders it in the sheet it always had.

- **The month panel's ‹ › are gone.** A swipe up or down on the days steps the
  month (the fourth pass), so the arrows only crowded the name.
- **Three ways in on a phone:** the date, the empty part of any day's row, and
  the day's heading under the month (which used to take the timeline there; a
  second tap on the day still does). On a phone and the iPad mini upright the
  day is the whole screen, not a sheet with the timeline above it. ← in the
  pill or Escape closes it. **A swipe left is the next day, right the one
  before**, and the timeline behind follows.
- **In Timepage's order:** the day word and "Weekday, Month D · Week N"; **All
  day** — events with no time of their own and multi-day ones — as tiles two
  abreast, each with its calendar's pill; **Schedule**, the timed events as a
  list, or **on the hours** with the clock button (remembered on the device,
  `field-notes.day-hours`): a ruler from 7 AM (or the first event) to 9 PM (or
  the last), each event a block as long as it lasts, overlapping ones side by
  side, a line at now on today; **On this day** — pages whose `dayOf` falls on
  the same date in earlier years, "a year ago", "3 years ago" — the
  resurfacing CLAUDE.md has wanted since August, in the one place it is asked
  for; **Weather** in full; **Remember**; **Written** (only on today, or when
  something was written). Sections with nothing in them leave out rather than
  saying so, except the schedule and Remember.
- **The weather card** asks Open-Meteo for more per day: sunrise, sunset, UV,
  the strongest wind and where it comes from, and the humidity range (wind in
  mph when the unit is °F). All optional, so a reading cached before this
  still renders, and a field the service leaves out is a line the card leaves
  out. Precipitation, humidity, sunrise, sunset, UV index, wind — with the
  high and low, the sky, and the town.
- **The same day on a tablet and a desk** is the column beside the timeline,
  with the same tiles, hours, On this day and weather. A click on the empty
  part of a row picks that day there.
- `openEvent` in `EventRow.tsx` is what a tap on an event does anywhere (card
  for read-only, page for Field Notes' own), shared by the tiles and the hour
  blocks.

`tests/day-page.mjs` (BASE on the dev server) checks the missing arrows, the
two new ways in, the whole-screen page, tiles, schedule, hours side by side, On
this day, every weather line, both swipes and Escape.

---

## Sixth pass (December 2) — Today, the first room of the restyle

Joshua asked for every room to match the calendar, and answered three
questions: headings and labels go to the wide Archivo (notes keep Spectral,
Playfair page titles and the pen); the tiles go to one colour, like the
calendar (event bars, notebook spines and the cream paper keep theirs); and it
comes room by room, each its own preview. Today is first.
`src/styles/today.css`, loaded after `timepage.css`.

- **Today wears the calendar's colour** (Settings → Calendar color, Timber
  teal by default; `ApprovedFrame`), and stands on its darkest depth
  (`gutterOf` in `lib/theme.ts`, the same mix as `--tp-gutter`), which is
  also the edge colour on Today now. "Follow notebook" still follows the
  notebook, as on the calendar.
- **One hue at a few depths:** the date is the one light tile (`--th-soft`,
  ink in `--th-deep`), where the tan was; Quick note and Theology are the
  lightest of the dark (`--th-raised`), where the oxblood and the teal were;
  the month and the reminders `--th-wash`, where the green and the navy were;
  the weather and the notebooks `--th-base`; the day is a timeline band with
  a darker spine. Siena's note stays cream.
- **Headings and labels in the wide Archivo:** FIELD NOTES, the date, QUICK
  NOTE, the month and year, the weather's temperature and range, the
  forecast, the spine, THEOLOGY, and every small label (TODAY, FROM SIENA,
  REMINDERS, NOTEBOOKS, the weekday letters) as the calendar's small spaced
  capitals. Event titles, reminders and Siena's words keep their faces.
- **The month's today is a filled circle**, as on the timeline and the heat
  month.
- **The weather line names the town only** ("Tulsa · Partly cloudy"), not
  the whole address, which wrapped on a desk.
- The wide face takes about a quarter more room than Oswald, so the narrow
  places give some back: the month heading scales with the screen, Quick note
  stacks on a desk, the spine and Theology are smaller there. Checked that
  every heading sits inside its tile at 320, 390, 600, 744, 820, 1000, 1133,
  1200, 1440, 1792 and 2560.
- The room heading is changed on Today only (`.board-screen .room-heading`);
  the other rooms keep theirs until their turn.

---

## Seventh pass (December 2) — the notebooks and pages

The second room of the restyle. `src/styles/notebooks.css`, loaded after
`today.css`. A notebook already wears its own cover colour through
`applyTheme`, so this room was already one hue at a few depths; the work
was the type, and the ground under the shelf.

- **The shelf on a desk** (the notebook list) stands on the colour's darkest
  depth, `--tp-gutter`, like the timeline and Today. Its heading is the wide
  Archivo, light, at 23px so FIELD NOTES fits the 272px column.
- **The notebook's name** — the switcher at the head of its list on a phone
  and on the leaf's toolbar — is the wide Archivo, light, in capitals.
- **The list's groups** (Pinned, Today, Yesterday, This week, a date) and
  **each page's line of when and how many words** are the calendar's small
  spaced capitals. A page's title stays in Archivo and its first line in
  Spectral; those are the page talking.
- **The page foot** (words, edited, tags) moves from Courier to the wide
  Archivo's small capitals; the tags keep the page's brass.
- **The pill's room name is the wide Archivo in every room** — it is one
  pill, so it moved once. Set at 11px and 110% so the longest names (The
  Workshop, Quick Notes, From Siena) fit the well unclipped; checked on
  thirteen routes at 390 and 1440.
- **The room heading is one heading in every room** (FIELD NOTES on Today,
  THEOLOGY, ST. JOHN), so it moved here once, through `--room-heading-font`,
  rather than on Today alone as the sixth pass had it — `tests/room-headings.mjs`
  holds them equal and caught the difference. 13px, 400, 125% wide, 0.22em.
- **Nothing on the leaf moved**: the writing, its headings, the pen, the
  28px grid.

---

## Eighth pass (December 2) — the other rooms

The last room of the restyle: the Workshop, Reminders, From Siena, Search,
Settings, Trash, Theology, the St. John desk and the Archive.
`src/styles/rooms.css`, loaded after `notebooks.css`.

- **Room titles** (THE WORKSHOP, REMINDERS, FROM SIENA, SETTINGS, TRASH,
  ARCHIVE) are the calendar's heading — the wide Archivo, light, in
  capitals — at 22–30px with the screen, and 21px heading Settings' narrow
  side column. Checked unclipped at 320, 390, 744, 1024, 1440 and 1920.
- **Settings' card headings** (SYNC, WEATHER, COLORS, the Journal and
  Advanced folds) are the same face at 20px.
- **Labels** — section names (Note, Reminders, Task updates, Saved,
  Tomorrow, Church reminders, Your schedule, On your list, Tools on the
  wall, Shop routine), the reminder count, Settings' subheads — are the
  small spaced capitals; **the dates stamped on a note or a reminder** are
  the same a step lighter, in the colour of the paper they sit on.
- **One colour:** these rooms stand on `--tp-gutter`. From Siena's three
  tiles took the theme's depths (wash, base, band) instead of a green, a
  navy and a moss of their own, and the reminder form took the wash instead
  of navy.
- **Kept as they are, on purpose:** cream paper (Siena's note, the St. John
  brief, the shop routine), the Workshop's wood, Theology's coloured covers
  and the St. John desk's coloured notes — things with a cover of their own,
  as a notebook's spine is; and the titles of writing (a Siena note's
  heading, a Theology book's name) in Playfair, as a page's title is.

---

## Ninth pass (December 2, morning) — one app colour, and a shorter Today

From Joshua's phone recording: he chose Rust from the colour bar on Today and
only Settings changed. The bar was recolouring the notebook last opened (St.
John), which Settings follows; Today and the calendar wore the separate
calendar colour and never moved.

- **One app colour.** `calendarColor` became **App color** in Settings →
  Colors (the key is unchanged, so nothing he set is lost). Every room that
  is not a notebook wears it and stands on its darkest depth; a notebook, its
  pages and the St. John desk wear their covers; the Workshop its wood;
  "Follow notebook" ('') is the old behaviour everywhere.
- **The colour bar follows where it is opened.** Outside a notebook it sets
  the app colour ("Field Notes · Rust"); inside one it sets that notebook's
  cover, as before.
- **Today on the iPhone and iPad shows today's events only.** Coming up stays
  on a desk (1200 and wider), where there is room for it.
- **Siena's tile on Today holds today's notes only.** Earlier ones are in
  From Siena, a tap on the tile's label away.

`tests/app-color-today.mjs` checks all four at a phone, an iPad and a desk.

`tests/desk.mjs` fails waiting for an "At the desk." heading on this branch's
base as well; it predates this work.
