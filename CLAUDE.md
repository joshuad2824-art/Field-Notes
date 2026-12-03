# CLAUDE.md — the notebook app

*Working brief. Drop this at the root of the repo. It's the context a fresh session needs before touching anything.*

---

## What this is

A personal notes and journal app for one person, Joshua Davis. It carries the Timber & Ink design system. It replaces Apple Notes, which he keeps returning to and never enjoys.

Seven apps have been tried and abandoned over the years: Apple Notes, Day One, Moleskine Planner, Google Keep, Evernote, Bear, Timepage. **None of them died of missing features.** Moleskine was the best-looking and died of session logouts. Apple Notes is the plainest and survives on reliability. That asymmetry governs every decision below.

Companion documents, all of which should be read once at the start:

- `docs/teardown.md` — the seven apps, what each got right, what killed it
- `docs/architecture.md` — sync, storage, backup, risks, cost
- `docs/visual-system.md` — palette, type, grid, formatting, the pen
- `docs/level-up-plan.md` — the App_Design research read against this build: what's missing, what's measurably wrong, and the order to take it in
- `spike/phase0.html` — the working editor prototype this repo grows out of

The app itself is at the root: `src/`, `index.html`, `netlify.toml`. `npm run dev`.

---

## December 3 (evening) — the agenda's month, wider

From Joshua's mock of the agenda on his desk.

- **No week number in the agenda's gutter.** The Sunday divider stays; only the number beside it is gone. (The day sheet's heading still says "Week 49".)
- **The agenda's docked month is wider, and the events do not move.** The date column shrinks to the date itself (60px) wherever the month is docked at ≥1000, and the month takes exactly what it gave up: 312px on a desk (was 248), 254px at 1000–1199 (was 228). On a desk the month's insides grow with it: the year at 38px, the month chips at 12.5px, the month's name at 28px, the days in 34px circles. The iPad mini upright and the notebook's own docked month (`.notebook-month`) are unchanged. The block at the foot of `timepage.css`.
- **The month grid's name wears no chevron.** It is a switch to the agenda, not a menu, and a chevron after a title means a menu. Its ‹ › stay. `tests/agenda-month.mjs`.

## December 3 (later) — one black sheet, and back to the notebook

From Joshua's recording of his desk.

- **The note section is one black sheet.** Clicking into an empty notebook used to change the right side: a card in the notebook's colour, floating on the desk, gave way to a different card on a different ground. Now the desk, the empty leaf and the open leaf are one surface: black, square, no shadow, **no dot grid**, and the same box whether a page is open or not. The fold mark sits where the open page's tool row puts it, so nothing moves. The night stock is black; a page set to paper stays cream, flat and gridless. The Workshop keeps its wood. `src/styles/black-sheet.css`, loaded last. This retires the dot grid (the 28px pitch still sets the line box; only the dots are gone) and the floating-card desk of decision 16.
- **A day opened from a notebook goes back to the notebook.** `parentOf('day')` was always its month. Now a day reached from a notebook, a page or the St. John desk remembers where it came from (`dayFrom` in `src/lib/router.ts`), and ← returns there. That holds while you move between the day and its events, and lets go once you go anywhere else. A day reached inside the calendar still goes up to its month. `tests/black-sheet.mjs`.

## December 3 — the month beside a notebook

Joshua, from his desk: in a notebook with all three columns open, the far-left column showed the notebooks — a second switcher, since the notebook's name at the head of its list already is one.

- **On a desk (≥1200) the notebooks' left column is the calendar's docked month** — the same `MonthPanel` the agenda docks (two views, the year, twelve month chips, the shaded month, the calendar dots), drawn by `ApprovedFrame` in a `.board-sidebar.notebook-month` column on the notebook's gutter. It is `away`: neither view is pressed, the Timeline mark opens the agenda on today, the grid mark opens the month, and a day opens the agenda on that day. Styles: the December 3 block at the foot of `timepage.css`. (`.board-month` was taken — it is Today's month tile.)
- **The list head is always the switcher on a desk**, not only once the column is folded (`railShown` is now only the in-Shell rail). Journal and + are in it, below the rule.
- **The fold mark names the month**: Fold the month · Fold the list · Show the month and the list. Same 3 → 2 → 1 → 3 cycle, same ⌘\\. This amends decision 13's "on a desk it appears once the sidebar is folded".

## December 1 — the calendar, after Timepage

From Joshua's screen recording of Timepage. Detail: `docs/2026-12-01 - Timepage Calendar Pass.md`.

- **The calendar has one colour of its own** (`settings.calendarColor`, Timber teal by default, '' = follow the notebook), applied on calendar/day/event routes in `ApprovedFrame`. Event bars are the only saturated colour there.
- **Calendar headings are Archivo Wide** (the variable cut, width axis) at 125% and weight 300; labels are its small spaced capitals. `src/styles/timepage.css`, loaded last.
- **The timeline** opens on its day with eight weeks above, grows at both ends, and anchors itself (Safari has no scroll anchoring). Sunday dividers (their week numbers retired December 3), today a filled circle, past days quieter, each day's sky and high on the right (forecast is 14 days now), and a chevron back to today. **Tests find a day's row by `data-day`, never by position.**
- **The month beside the timeline** (`MonthPanel`, `HeatMonth`): a swipe right on the timeline or a tap on the month up its edge slides it in and pushes the timeline over. Days are shaded by how full they are; calendar dots shade by one calendar (`lib/calendar-sources.ts`, the bars' own colours). A second tap on a day takes the timeline there. The phone's calendar screen uses the same heat month.
- **On a desk, the iPad on its side and the iPad mini upright the month is docked** (`MONTH_DOCKED`: ≥1000 and 700–819) as Timepage's Mac sidebar: views, year, twelve month chips, the shaded month, the dots. Between 820 and 999 it still slides in. **A day's events stay together beside the date** from 820 up — one column, a second only past four (`--rows`).
- **Every event on a busy day is listed** (the "N more" fold is gone). **A tapped read-only event (Apple, St. John, Davis) raises its card** — `EventCard`, drawn once in `ApprovedFrame`, raised by `openEventCard`; Field Notes' own events still open their page. Heat steps are 1–2 / 3–4 / 5+ with every calendar counted; a vertical swipe on the month's days steps a month; the month opens on today while it's on screen.
- **The day, whole** (`DayPage`): all-day tiles, the schedule as a list or on the hours, On this day (same date, earlier years), the full weather (Open-Meteo daily sunrise, sunset, UV, wind, humidity — all optional fields), Remember, Written. On a phone and the iPad mini upright it is the whole screen, opened from a date, a row's empty part or the month panel's day heading; swipe left/right steps days. Wider, it is the column beside the timeline. The month panel has no ‹ › — the swipe steps it. `openEvent` is the one tap-an-event rule.
- **The restyle goes room by room** (Joshua, December 1): headings and labels in the wide Archivo, notes keep Spectral, Playfair titles and the pen; tiles in one colour at a few depths; event bars, notebook spines and cream paper keep theirs. **Today is done** (`src/styles/today.css`): it wears `settings.calendarColor` and stands on `gutterOf` it. **The notebooks and pages are done** (`src/styles/notebooks.css`): chrome type only, the shelf on `--tp-gutter`, the pill's name in the wide Archivo everywhere; nothing on the leaf moved. **The other rooms are done** (`src/styles/rooms.css`): titles in the calendar's heading, labels as its small capitals, the rooms on `--tp-gutter`, From Siena's tiles in the theme's depths; paper, the Workshop's wood, Theology's covers, the St. John desk's notes and the titles of writing (Playfair) keep theirs. **The restyle is complete.**
- **December 2: one app colour.** `settings.calendarColor` is now **App color** (Settings → Colors): every room that is not a notebook wears it — Today, the calendar, Settings, Search, From Siena, Reminders, Trash, the Archive, Theology — and stands on `gutterOf` it, edge included. A notebook, its pages and the St. John desk keep their covers; the Workshop keeps its wood; '' still follows the notebook. **The colour bar sets the app colour outside a notebook** and the notebook's cover inside one (its label says which). **On Today, Siena's notes are today's only**, and **Coming up shows on a desk only** (≥1200): on the iPhone and iPad the schedule is today's events. `tests/app-color-today.mjs`.
- **December 2: calendars can be switched off.** Settings → Calendar opens with **Calendars**, one switch per calendar (Joshua, Family, Davis at Home, Apple Calendar, St. John), each in its bar's colour. A calendar switched off is gone from the calendar, the day and its timeline, the agenda sheets, Today and the widgets together, because all of them take events through `mergeCalendarEvents`, which now takes the hidden list as its last argument (`useHiddenCalendars`, `lib/calendar-sources.ts`). The sidebar month, which built its own list, filters the same way. A device preference in localStorage beside the month's shading filter, stored as what is *hidden*, so a calendar added later arrives on; nothing is fetched differently, so switching back on is instant. A shading pick on a hidden calendar falls back to All. The St. John desk is its own room and keeps its schedule; Search is untouched. `tests/calendar-toggles.mjs`.

## November 11 — share, find in page, undo delete, search

The review's second pass, Joshua asking for sharing first. Detail: `docs/2026-11-11 - Share, Find and Search.md`.

- **⋯ → Share** hands a page to the system share sheet as *readable text*, never markdown (`src/lib/share-text.ts`: ☐/☑, •, tables as `a  ·  b`, links as words then address), with its pictures when the system takes files. **Share selection** shares only the picked words, widened to the line when they start inside a hidden marker; **Copy text** for a desk. The payload is prepared when the menu opens, because iOS only opens the sheet inside the tap. It is the first thing in ⋯ and named, not an icon: a `SheetItem` with `named`.
- **Find in page** — ⌘F or ⋯ → Find in page — is a bar under the tools (`src/editor/find.ts`, `FindBar.tsx`). The browser's find can't see lines CodeMirror hasn't drawn. Matches are background-only marks (the grid holds), never inside hidden text (`find-ranges.ts`), and Escape closes the bar without going up.
- **Deleting a page offers Undo** for six seconds beside the pill (`field-notes:undoable`, any action can raise it).
- **Search:** the notebook filter runs inside the index before anything is cut; counts are true; words are ANDed (OR only as a fallback); events and Siena items match word by word; every matched word is marked; groups are ordered by best hit; one search per 90 ms pause.

## November 10 — daily use: Quick Notes, Reminders, live sync

Joshua's answers to the decisions in `docs/2026-11-10 - Daily Use Review.md`, and three requests of his own. Detail and verification: `docs/2026-11-10 - Daily Use Pass.md`.

- **Quick Notes is a notebook** (`quick-notes`), seeded on boot at `updated: 0` like Journal. A quick note with no notebook picked files there on ✓ and is an ordinary page from then on. It can be renamed and recoloured but not deleted (`isKept`). The quick note's dots are named chips.
- **Reminders have a room**, `/reminders`, the sixth in the pill's sheet (⌘6). Add, edit, complete, remove, and Undo for the last two. **St. John's reminders stay on the St. John desk**; this room only counts them. An edit is a *replacement* — a new reminder, the old one closed — because Siena's merge takes words and time from the mirror (`siena-reconcile.ts`). *Removed* is `completedAt` + `resolvedAt`; *replaced* adds `requiresAction === false`. No schema change. See `src/lib/reminders.ts`.
- **Overdue** is a small dot before the due time, named for screen readers. Not a colour on the words.
- **The app goes back to where it was put down** if an installed launch lands on Today within two hours (`src/lib/resume.ts`, imported first in `main.tsx`).
- **Sync is near-instant.** A write made as the app is put down is pushed at once, pages first, with keepalive (3,018 ms → 13 ms). A device that pushes rings a Realtime **broadcast** channel (`src/sync/realtime.ts`), and the others pull at once. It carries no data and does not use row-change subscriptions, because the row policy reads request headers and a socket has none. The heartbeat is one minute while the doorbell is down and five while it is up. **The network rule below gains a fourth leaf:** `realtime.ts` holds a socket and calls no `fetch`.
- **From Siena on Today** shows the newest unread note in full and every other open note as a headline (unread first, then read-but-open, quieter). Each headline goes to `/from-siena#siena-<id>`.
- **Today on a desk:** the lower row is one level band, tiles that hold more fade at the foot (`useOverflow`, `has-more`), and the day card uses its whole width for whichever section it has (a quiet week is still a card with no words). The iPad upright's Notebooks tile is restored. New styles are `src/styles/daily.css`, loaded last.

## October 14 (later) — Today by device, and one pill

From Joshua's phone and his iPad mini 6 (a long screenshot and a screen recording). Detail: `docs/2026-10-14 - Today by Device and One Pill.md`.

- **The phone's order is Joshua's.** Quick note and the date, the weather, the month, the day's schedule with what is coming, Siena's note, the reminders. The notebooks, the Workshop and the two-week strip are not on a phone.
- **The iPad has its own board** (`src/styles/home-board.css`, the last stylesheet, which places every tile by name below 1200px). Upright (600–999): two columns, the month beside the schedule, the weather lying down across the top, the reminders in two columns, the notebooks and the Workshop closing the page. Wide (1000–1199): twelve columns in four rows — quick note, date and weather; the month and the schedule; Siena and the reminders; the notebooks and the Workshop — so the first screen holds the schedule, the month and the weather. The month is no longer square below 1200; it takes the height its row gives it. **The desk (1200+) is unchanged.**
- **One pill, at every width.** ← · the room by name with a caret · +, and the name raises the one sheet with the five rooms and the six back rooms. The tablet and desk pill (five room icons, ⋯, a sliding well and a caption) is gone, with its `menu`, `wellX`, `peek` and `arrival` state. Measured identical (size, offset, marks) at 390, 744, 1133 and 1440 on five routes. **A room is two taps on a tablet or a desk now, not one**: that was the price of the cleaner pill, and Joshua chose it. ⌘1–5 / ⌃1–5 still open the rooms in one keystroke. `--pill-lane` is one height everywhere.
- DOM order is unchanged, so on a phone the visual order is not the tab order; the board is placed with named grid areas.
- This retires the "on a tablet or a desk the pill keeps every room" half of decision 13 and of the October 13 notes below.

## October 14 — no scrollbars, a steadier pill, and what offline means

From Joshua's own screen: a scrollbar showed down the side of the day agenda, and in a recording of the notebook screen the toolbar blinked in and out while a long note was scrolled. He asked for no scrollbars anywhere and an end to the blinking. Detail, measurements and the offline answer: `docs/2026-10-14 - Scrollbars, Toolbar Flicker and Offline.md`.

- **No scrollbars, anywhere.** One rule in `base.css` — `* { scrollbar-width: none }` and `*::-webkit-scrollbar { display: none }` — and the two places that drew a bar on purpose are gone (the columns' own hand in `base.css`, and a 5px bar in `app-design.css`). This retires the "frame keeps its bar" half of the October leaf decision under Known open items: **the leaf was never the only surface that draws none; now nothing draws one.** `tests/no-scrollbars.mjs` walks eleven routes at a desk, a tablet and a phone, reads every element rather than only the overflowing ones, and is launched without `--hide-scrollbars` so the width half is not a free pass (its control scroller costs 15px here). It fails on the old styles and names `div.agenda-days.scroll` and `aside.agenda-sheet.scroll` — the bar in the screenshot.
- **The pill asks for a run, not a nudge.** It used to answer every scroll event: down >2px receded it, up >2px returned it, and 260ms of quiet returned it. A mouse wheel (notches wider than 260ms apart), a trackpad's momentum, and CodeMirror correcting `scrollTop` by a few pixels as it measures lines it had only estimated all used all three. The rules are `src/lib/pill-scroll.ts`, pure and proven on node: a run is travel one way, measured to its furthest point; down needs 64px, up needs 48px; a step back of less than a line (24px) neither ends a run nor adds to one; a verdict holds 500ms before a scroll may reverse it; the pill returns 800ms after the scrolling stops; a mouse move within 500ms of a scroll, or of under 6px from where the pointer last reached, is not reaching for it; typing cancels the pending return, so what the page scrolls to keep the caret in view never brings the pill back mid-sentence; and the dim waits for the scrolling to stop too. Counted on a long note: 24, 32 and 40 flips before (wheel notches, a slow read, a still mouse) and 2, 2 and 2 after — away as you read down, back as you stop or scroll up. `tests/pill-scroll.mjs`.
- **A scroller measured to the furthest point of its run, not to where it is this instant.** The first version restarted the count at every nudge back, so a page read down at 30px a screen with a 6px correction between each never said anything, and the pill never tucked away. The test that caught it is the editor's own `scrollTop` moved forward 30 and back 6 forty times.
- **Offline works, and was checked rather than assumed.** With the service worker active and the network switched off in a real browser: Today opens, an earlier note lists and opens, a new note can be written, and it is still there after a reload; both notes are there on reconnect. The editor is not a lazy chunk (`manualChunks` makes it a vendor chunk loaded at boot), so there is no screen that needs a file the worker never saw. What still wants a network is exactly what always did: sync, weather, the calendar feeds and Siena. The service worker is registered only over https, so a local preview never exercises it. Two soft spots, written down because neither has been seen to bite: the first-ever visit loads its files before the worker takes control, so it needs a second online load before it is offline-ready; and a version bump deletes the previous version's asset cache at activation, leaving the HTTP cache (`immutable`, a year) to cover until one controlled online load refills it. This release did not bump the worker, for that reason.

## October 13 quieter controls (third pass)

Joshua asked for the whole of the quieter-controls proposal and three calendar changes (`docs/2026-10-13 - Quieter Controls.md`; the measurements are in `docs/2026-10-13 - Toolbars and Navigation Proposal.md`). It supersedes the two sections below where they differ.

- **The pill holds still.** On a tablet or a desk every mark has a fixed slot on every route; ← keeps its slot even where there is nowhere up to go; the room you are in is a well that settles from slot to slot; its name is a caption above the pill (under the pointer or focus, and briefly on arrival), never a label that widens it. Under a resting mouse the pill dims to 40% instead of receding; it still recedes while you scroll down or type.
- **The phone raises one sheet.** The pill is ← · the room by name (a notebook's own name inside one) with a caret · +, at one width. The name raises the five rooms with their names and the six back rooms beneath — anywhere in two taps. A short swipe up on the pill raises it too.
- **+ names its choices.** Where a room implies nothing: Page (and the notebook it will go to), Event (today), Quick note.
- **One fold mark.** The leaf's top-left mark steps notebooks + list + page → list + page → page alone → back, drawn with a line per open column; ⌘\ steps the same cycle (`cycleColumns` in `src/lib/settings.ts`); ⌘⇧\ still toggles the notebooks alone. The list head's ‹ › is gone.
- **Aa opens in the toolbar's own row.** Sections as a segmented control, then the tools, undo, redo, and Aa lit to close. Where the tools don't fit (phones, leaves under ~1320px) they take one line under the sections: two bands at most. No × in the strip. Undo and redo don't close it.
- **A chevron after a title means a menu** (`TitleChevron`): notebook names, St. John, the month, the day heading, the Workshop heading, a plan's title.
- **A plan's sections are a sticky row of chips; Settings' sections on a phone are one sideways-scrolling row.**
- **Evening follow-up.** The `theme-color` meta is fixed at the room's #001011 and never changed at runtime: iOS reads it for the status bar when the app opens and doesn't reliably read it again, so the Workshop's brown stuck behind the clock on every screen. The day agenda's side column (month label, day names and numbers) sits on #001011; the bands keep the notebook's colours.
- **Home's month card lays its weeks out; it doesn't derive them.** On a 1792 × 1109 MacBook window the last week ran past the card. The calendar inside the square card is pinned with absolute insets and each level is a grid whose last row is the remainder, so no percentage height sits in the chain (the old flex-in-aspect-ratio chain resolves differently between engines). Checked at 1200–2560 wide and in a six-week month; `controls-review` asserts every week sits inside the card at each width.
- **Events carry no source line** ("Work · Read only", "Family calendar"): the bar's colour says it, the row's accessible name keeps it. **The phone calendar's day sheet lists the day's events only**, and sits lower under the month.

## October 13 controls review

Joshua approved the October 12 controls review whole (`docs/2026-10-13 - Controls Review.md`). The goal is one quiet control grammar everywhere: no screen is a dead end, every control appears once, no on-screen text explains the app to its only user, and every board uses its space. The look is unchanged.

- **The pill is the grammar.** Identical on every route (decision 13, amended). It recedes into a 36×4 bar while you scroll down, while you type, and after three still seconds under a mouse; it returns on scroll up, at the end of a scroll, on any pointer movement, or a tap on the bar. Every scroller keeps a lane for it (`--pill-lane`).
- **Up, not back.** `up()` in `src/lib/router.ts` gives every view one fixed parent (page → its notebook's home → Today; day → its month; event → its day; plan → Workshop; tag → Search; the back rooms → wherever they were opened from). It steps back through history only when the entry behind is that parent, so an in-app ← never leaves the origin. Esc closes what is open (`src/lib/dismiss.ts`), then lets go of the caret, then goes up; ⌘↑ goes up when no field holds the caret; ⌘1–5 and ⌃1–5 open the five rooms.
- **Tap the thing.** Contextual controls live on what they act on: the month's name toggles month ⇄ day agenda; a day's heading opens its month; an event's title edits it; a plan's title holds Add image, Edit and Print; a held or right-clicked spine opens the manager on that notebook to rename and recolour it; a reminder's words open its details; an empty notebook's leaf starts a page.
- **The October 12 Workshop note is amended.** The Workshop heading's menu keeps New plan, Add equipment, On my desk and Workshop pages, and drops its links to the other rooms, which the pill carries. Workshop pages has its own route now (`/n/<id>/pages`): `/n/<workshop>` still opens the Workshop, which is why that link had quietly led back to where it started.
- **The October 12 calendar note is amended.** The upper-right calendar tools (the list/calendar toggle and ⋯) retire. The month name, the pill and the event's own ⋯ do their jobs.
- **The October sheets are one sheet.** `pdf-adjustments.css` and `reference-corrections.css` were folded into `redesign.css`, pixel-identical at six widths; see the release doc for the method and for why every `!important` stayed.

## October 13 phone pass

Joshua's iPhone overturned two parts of the controls review, and he approved the change (`docs/2026-10-13 - Phone Pass.md`). **On a phone the pill is three marks** — ← · the room you are in · + — and the room's mark raises the five rooms and the app menu above it; on a tablet or a desk the pill keeps every room and shows ← only where it goes somewhere other than Today. **A notebook's name is always the switcher**, the St. John desk's included, and carries a small chevron; Notebooks tapped from inside a notebook raises the same shelf above the pill. While an event's form is open, + is its ✓. The written-day rings on the month stay.

## October 7 Workshop and calendar update

Joshua requested one Workshop destination for physical-project plans and a small owned-tools card, original images inside plans, and a return button to the plan list. Family events belong alongside native calendar events, identified by a colored Davis / Read only tag; connection controls belong in Settings. This supersedes separate Plans/Workshop navigation and the separate Davis dashboard panel. The current implementation and verification status are in `00_START_HERE.md`, `docs/project-desk.md`, and `docs/siena-plugin.md`.

## September 23 navigation and reminder revision

Joshua authorized the first pass in `docs/2026-09-23 - Proposed Edit Priorities.md`.
Journal's purpose is still undecided. It now sits in the notebook content area,
separated by a rule, away from Trash and Settings. Its reserved status and weekly
collection behavior are unchanged. This supersedes the placement described in
older decisions 4 and 19 below.

Fixed navigation and status controls use the original Field Notes icon set through
`src/components/Icon.tsx`, with accessible names and full-size touch targets.
Notebook names, Journal, New page, and Today retain text. Reminders use one concise
message plus due time; additional body content, source, and reading status are
available under Details. Completion stays directly available and remains separate
from reading status. Stored content is preserved.

## Settled decisions

Do not relitigate these without being asked. Each was argued through.

1. **One page type.** Not notes-and-entries-and-tasks. A page, plus light attributes: notebook, tags, pinned, optional entry date. The four uses (capture, long-form, journaling, reference) come from attributes, never from separate sections. **The weekly journal entry is a page too** — same envelope, same markdown, same `dayOf` — which is why export, import, sync, search and tags needed no change at all to carry it. See decision 26.
2. **No login, ever, after first run.** Device pairing with a non-expiring key. No sessions, no email, no password. The editor has no awareness a network exists — writes go to local storage and return immediately. Sync may fail without ever blocking the page. **Built now, and the key is the whole of it**: the first device generates 256 bits, its SHA-256 is the vault id every row is stamped with, and the server compares that hash against the one it computes from the request's own header. There is no accounts table, no token to refresh and nothing that can expire — which is the structural answer to what killed Moleskine rather than a longer timeout.
3. **Markdown files are the storage format.** Export is trivial because storage *is* the export format. No proprietary document tree.
4. **Notebooks: exactly one level.** Seeded as Field Notes, The Workshop, The Hearth, Church. They are *data* now, not a constant — any notebook can be added, coloured from the palette (and re-coloured later; the dot in the manager is the control), or deleted, and deleting one tombstones its pages for the usual thirty days. The colour is said twice: a 9px dot whose cream hairline is the load-bearing channel (the fills sit at 1.1–1.5:1 against the rail and always will), and a 2px band along the bottom of the list head, which is what actually reads at a glance. Still no nesting, ever. Tags cut across notebooks. **Since August 2026 there is a fifth, called Journal, and the shelf does not show it.** It is an ordinary row in the file and reserved in the interface: not in the rail's notebook list, not in the manager, not offered to a capture route, and never remembered as the notebook the app opens into. `notebooks.ts` refuses to rename, recolour or delete it — reserved by refusal rather than by resurrection, because a notebook that could be deleted and then came back on the next boot would be a notebook that ignores you. Adding it to `DEFAULT_NOTEBOOKS` does nothing on a device that has already run, since that array only ever seeded an empty table, so it is upserted on boot and stamped `updated: 0` for the same reason the other four are.
5. **The syntax is never shown.** Not on hover, not on the active line. He will never want to see markdown. It lives in the file, not on the page.
6. **No pinch zoom; a deliberate one instead.** `user-scalable=no` stands — a pinch that rescales the layout wrecks the measure and the grid together. But a page standing on a big screen in front of a room is a different need, and the tray now steps the writing from 100% to 200%. The type and the 28px pitch scale as one, and the steps are quarters *because* of that: at 1.3 the line box is 36.4px, the browser rounds it to 36, and the dots walk out from under the writing a third of a pixel a line. 1, 1.25, 1.5, 1.75 and 2 give 28, 35, 42, 49 and 56 exactly. **Amended, August 2026: the dial does two jobs now.** Spectral 17 sits in the recommended legibility band at a phone's distance, at the ISO floor on a tablet, and below the minimum at a desk — so the dial's *first-run default* is where the reading size lives: 1.5 on a desk, 1.25 on a tablet, 1 on a phone, told apart by pointer and screen. The default was given to the dial rather than to `--text-base` because a second, independent scale would multiply against the quarters (1.25 × 1.25 = 1.5625) and walk the dots out from under the writing. It is a first-boot value, applied once and marked; a device that has stepped the dial keeps its choice, including a deliberate return to 1.
7. **No handwriting / Pencil canvas.** Closed deliberately; removed the project's largest engineering risk.
8. **Solo use.** No sharing, no collaboration, no permissions. Conflicts are only ever between his own three devices.
9. **Web, not native — provisionally.** All three devices are Apple, so Swift + CloudKit is technically the better answer to the "never sign in" requirement. Web wins on iteration speed, which is what an app whose success is about *feel* actually needs. Revisit at the end of Phase 1, not before.
10. **Pen and stock are per-page attributes with an app-wide default behind them.** Settings holds the default; a page only stores its own value once it has been given one deliberately, so changing the default moves every page that never disagreed with it. This is still not light/dark mode — the frame stays night either way, and the setting chooses what stock the leaf is cut from.
11. **The page screen has no banner.** The leaf starts at the top of the screen and its own top margin carries the tools: back, the formatting row, undo/redo, and the ⋯ menu. Pin lives in that menu. The only thing above the page is a thin band behind the status bar, which exists so white status text stays legible over a cream leaf. **Amended, August 2026: on a phone a night page takes the band with it**, so the screen is one colour top to bottom — but only on night. iOS draws the clock and the battery in white and there is no asking it not to, so a cream band would be a status bar you cannot read, which is the entire reason the band was put there. Paper keeps the frame's teal, and so does every width at or above 1120, where the leaf is inset and the band reads as one piece with the desk. Elsewhere it is the frame's own teal and it is the *whole* standoff — where the desk would otherwise add its own margin above the leaf, that margin is reduced by whatever the band already gave, so a device with an inset gets one band and not two stacked.
12. **While the keyboard is up, nothing on screen but the tools and the text.** The page foot — word count, edited time, tags — is for looking at a finished page, not for writing one, so it gives its line back while you type and returns when the keyboard goes.
13. **Three widths, three columns.** Past 1120px the app is a rail (264px), a page list (372px) and the desk. **Each column folds on its own** and both choices are remembered: the `☰` on the desk takes the list (⌘\), the `‹` in the rail's wordmark row folds the rail, and the `☰` in the list head brings the rail back (⌘⇧\). Every column carries the control for the one beside it, so no state is a dead end. Below 1120 nothing is docked — the list is the whole window, a page replaces it, and the rail slides over as a drawer that starts closed. Crossing the boundary reconciles the drawer. **Amended, October 13, 2026: one pill, and the name is the switcher.** The floating pill shows at every width, desktop notebook views included, and is the same on every screen: ← (up), Today, Notebooks, Calendar, Workshop, From Siena │ the app menu (⋯) and +. The notebook's name at the top of its page list is the notebook switcher at every width — a popover of every notebook as a coloured dot and its name, Journal below a rule, and a quiet + to add one. Below 1200 it replaces the drawer, whose button the redesign had hidden; on a desk it appears once the sidebar is folded, because a docked sidebar already is the switcher. The desktop sidebar stays as the notebook list and its fold. Its footer (Today, Colors, Trash, Settings) retires: Today is in the pill, the other three in the app menu.
14. **The date is the masthead.** There is no chrome bar anywhere. The rail opens with the wordmark, the day numeral in Playfair at 76px, and a **full month** below it. Two marks, and a day can carry both: an unfilled ring means something was written that day, and the one filled brass dot is today — the only thing on that grid that glows. The numeral opens the month whole, at `/calendar/YYYY-MM`, with that month's pages listed under it in the order they were written. Any day opens at `/day/YYYY-MM-DD`. All of it is a lens over the same pages and never a place they live. The shelf screen and the four cover cards are retired.
15. **A page sits on the day it was written** — `entryDate ?? created`, in one helper, `dayOf`. Not `updated`: a journal whose March page jumps to August because a typo was fixed in it is telling you about the typo, not about March. The rail's marks, the day view and the month view all go through that one function so they can't drift apart.
16. **The leaf fills the desk.** `max-width: none`; what's capped is the *measure*, fluid up to 900px, so the text widens with the window but a 27" monitor can't produce a 200-character line. Under 1120px the page is edge to edge — no desk, no shadow, no radius.
17. **The toolbar at rest is five marks, not eleven.** `☰`, undo, redo, `Aa`, `⋯`, with `Saved` among them. Undo and redo earned their place back by daily use; nothing else did. Everything that *shapes* the page still lives behind `Aa`. **Amended, October 13, 2026: a saved page says nothing.** `Saved` no longer shows when the page is saved. A small mark appears only while a save has been pending for more than about two seconds (`Saving`), or after one has failed (`Not saved`). While the writing moves the toolbar steps back to a third of its opacity, and returns on hover or after a 1.5-second pause. `Aa` lives only here; the pill's copy of it retired, as did the page foot's "Back to list", which the pill's ← does.
18. **The tray is a strip, not a box.** It opens along the top of the leaf rather than dropping a tall rectangle over the writing, so the page being shaped stays in view while it is shaped. Past the width it has it scrolls sideways, and the order is deliberate: styles, blocks, marks and colours first, because what scrolls off the end should be the occasional things. Placement moved out of it entirely — a picture's own plate already carries those three marks, and in the strip they only ever set the side the *next* picture would land on.
19. **New page belongs to the list, not the rail.** The button sits at the foot of the column showing the pages it will join, at every width — and it is the *right* button rather than always the same one: in the journal, where nothing is written by hand, the foot offers **Collect last week** instead. The rail's foot is Trash and Settings, the app's two back rooms, **plus the journal above them** — which is a notebook row, not a third back room, sitting below the rule because it is not on the shelf you pick from. **Amended, October 13, 2026: creating moved to the pill's +.** The list foot's + retired, and so did its review button. The principle survives — the button is still the *right* one for where you are — but it lives in one place now. + makes the obvious thing for the room: a page in that notebook or on the St. John desk, an event on the day being looked at, a plan in the Workshop or on a plan's own view. In Journal it is **Review last week**, through the same `collectWeek(lastWeekAt())`, and it files a review in Journal rather than a page somewhere else. Where no room implies one — Today, From Siena, Search, Settings, Trash, a tag — it raises a small chooser: page · event · quick note, icons with names, the page going to the remembered notebook. On New event and under an open quick note it is dimmed and inert.
20. **A conflict costs a duplicate page, never a paragraph.** Last-write-wins decides which version keeps the page's id; the losing one is written as its own page in the same notebook, opening with a `> Conflicting copy · <date> #conflict` line so it is both visible in the list and findable under a tag. Never a merge dialog. The whole decision is one pure function in `src/sync/reconcile.ts` with no Dexie, no fetch and no clock in it, which is why `npm run check` proves the truth table on node without a server.
21. **The mirror keeps tombstones forever; the device keeps them thirty days.** A page purged locally after its thirty days leaves its marker on the server, so a device that was switched off for a month cannot walk the page back in when it returns. Tombstone rows are a few bytes and permanence is worth more than the space.
22. **The weather is chrome, not a feature.** One line under the month in the rail, and on the date at the top of the list where the rail is a drawer — a temperature, a symbol for the sky, and the day's range. Open-Meteo, because it needs no key: a key in a client-side build is a key in public, which would have meant a server, for weather. **Amended, August 2026: the word became a drawing.** It used to be `OVERCAST` in tracked Courier, and the argument for that was that every mark in the app is a typed character. The obvious replacement — ☀ ☁ ⚡ — was checked rather than assumed and does not work: none of the vendored subsets contains U+2600–26FF, U+2744 or U+25CF, so a typed sky would fall back to the operating system's, in colour on Apple platforms and different on every other, which is both the coloured picture the original decision avoided *and* a break in the reason the type is vendored. So it is a small inline SVG set in the app's own hand — hairline strokes, `currentColor`, ten families, and a moon rather than a sun after dark, which is what `is_day` is now asked for. `conditionWord` did not go away: it is the accessible name and the hover, so the line says exactly as much to a screen reader as it did when it was text. With the word gone, the compact variant no longer has to give up the day's range for want of room. It renders nothing at all until there is a reading — no placeholder, no spinner, no dash — because a slot held open for information that hasn't arrived makes the app look like it is waiting, and nothing here is allowed to look like it is waiting.
23. **Location is an explicit Settings action.** Amended October 2, 2026: weather refreshes reuse the saved place, including previously saved device coordinates. Launch, resume, reconnection, unit changes, and Check now never request device location. Settings → Weather offers Use this device (or Ask again after a refusal), and a named town remains an alternative. A failed explicit request preserves the previous place. The weather place stays fixed until changed here, including during travel. Browser/device permission lifetime is outside the app’s control; an explicit location request may prompt again, so the app does not promise permanent permission.
24. **Nothing reads `env(safe-area-inset-*)` directly.** `--safe-top` and `--safe-bottom` in `tokens.css` are the only two places it appears. A desktop browser always reports zero for both, so the notch and the home indicator are invisible to us unless we can set them — and `npm run check` sets them to what an iPad reports and asserts on the bands that come out.
25. **The bottom edge of the screen is two separate things, and both had to be right.** The app is one — see below — and the *canvas* is the other: whatever the system paints outside the layout viewport comes from `html`'s background, so `html` has one and it follows what is actually at the bottom of the screen. **The app is the screen, and nothing measures it unless a keyboard is up.** There is no band along the bottom because there is nothing there for a band to be: `#root` is pinned to the bottom of a body that is already `position: fixed; inset: 0`. Sizing the app to `visualViewport.height` was the band — the viewport stops short of whatever the browser is holding back, and the frame showed underneath. That was closed for an installed app first and left open in a browser on purpose, so the foot of the list wouldn't hide under Safari's toolbar; the honest reckoning is that a band you look at every day is worse than a button that needs a toolbar tapped away. So the overlay is now a *token*, `--browser-bottom`, and `--safe-bottom` takes whichever of it and the home indicator is deeper. **What has something to tap in it pads itself; nothing shortens the app.** A trailing `.scroll` pads itself the same way, because a column that ends in a scroll has no foot to do it.

26. **The journal is a weekly page, assembled and then optionally written up.** Once a week it gathers everything written across every notebook into one entry that retells the week. It is an ordinary page (decision 1) in a reserved notebook (decision 4), and the two halves of it are deliberately separate. *Collect* is mechanical, deterministic and offline: it reads `weekOf` — the app's one idea of a week, Sunday-first, not a second one — gathers every live page whose `dayOf` falls inside it, and writes the week's range as a heading, a section per day that had pages, each page under its own title with its notebook named, and the week's tags at the foot. Full bodies, not excerpts: this is raw material to be pruned by hand, and an entry assembled from summaries has already thrown away the thing being summarised. *Write it up* hands that page to a model and replaces it with prose. It is a button and never a schedule, it is off unless a key has been pasted into Settings, and until it is pressed a week with no network still produces a real entry. **The feature that ships is the one that cannot fail, and the model is laid on top of it.** Collecting the same week twice updates the entry rather than making a second — keyed on notebook plus `entryDate`, the same discipline as `once()` in `capture.ts`. `entryDate` is the week's Sunday, so the entry sits at the head of the week it covers when a month is read top to bottom. Entries appear in their day group in the calendar like any other page, with a strip above the day groups listing the month's entries — a place to find them as a set, which is the one thing a lens organised by day cannot offer. They put **no** mark on the month grid: a ring on the Sunday would say "you wrote on the 17th" about a page assembled out of the other six days, and the mark has always meant one thing.

27. **The mark is exempt from one-accent-per-view.** The puffin portrait in the rail head is a full-colour picture with a saturated orange beak — around 5.3:1 on teal-900, close enough to brass to compete with it. That is deliberate and it is the only exemption: everywhere else the rule stands, and the rule is still not spent on the weather. The crop is what makes the mark work at all rather than a plate behind it: more than half the portrait's pixels fall under 1.5:1 against the rail, all of them in the coat and the flat cap, so cutting below the beak removes the parts that dissolve instead of adding a disc to hold them up. The bird faces right, into the name. `FIELD NOTES` beside it is typed — Oswald 500, already vendored, already the register the app's signage speaks — so there is no wordmark artwork to maintain and the name is selectable text.

---

## The stack

- **Vite + React.** Not Astro — the Timber & Ink site is Astro, and it's the wrong tool for an offline-first app with a service worker and live local state. Same tokens, different framework.
- **Dexie over IndexedDB** for local storage. Primary store, not a cache.
- **MiniSearch or FlexSearch** for full-text search, entirely on-device. Search never touches the network.
- **Netlify** for hosting; he already ships there.
- **Supabase** for the sync mirror, and it is three tables and one function — `supabase/schema.sql`, run once in a fresh project. No edge function, no server code, no sync endpoint of ours: the reconciliation is on the device and the server is PostgREST with a row policy. The policy is the whole of the auth, and it reads `current_setting('request.headers')` for the vault key rather than any JWT, because a JWT is a session and a session is the thing that must not exist here.
- **Design tokens** come from his real files — `colors.css` v2.2, `typography.css` v2.1, `surfaces.css` v2.0, `spacing.css`, `base.css`. Copy them in; don't reinvent values. Three added hues: oxblood `#530a28`, forest `#123737`, navy `#082744`.

## Data model

```
id         uuid, stable
notebook   one of the four
title      derived from first heading or first line, never required
body       markdown
tags       derived from inline #tags in body
created    timestamp
updated    timestamp
pinned     bool
entryDate  optional — the date this page is "about"
pen        ink | felt
stock      paper | night
deleted    tombstone, 30 days, never a hard delete
```

The journal added nothing to it either, and that was the point: an entry is a
page in the `journal` notebook with `entryDate` set to the week's Sunday, and
nothing anywhere had to learn a second shape.

Sync added nothing to that envelope, deliberately. What this device and the mirror last
agreed on for each row lives in its own Dexie table (`synced`), keyed `p:`/`n:`/`i:`, so
nothing sync-shaped can leak into an export or into what a page *is*. Notebooks did grow
two fields — `updated` and `deleted` — because they are rows on three devices now, and a
notebook that merely vanished would be handed straight back by the next device to sync.

## Layout rules that are load-bearing

- Body: Spectral 17px, line-height **28px exactly** (1.647), measure 64ch.
- **Every block height is a multiple of 28px**, headings included, so the dot grid never drifts out from under the text. Break this and the page stops looking like paper.
- Dot grid pitch 28px. Paper: `rgba(20,42,43,.10)`. Night: `rgba(246,243,236,.06)`.
- Quiet text on paper is `--cream-quiet-ink` (#6f6c66), never `cream-500` — that is a *frame* quiet, and on cream it computes to 2.27:1 and vanishes. Night's quiet (`teal-300`) was always fine.
- Two stocks on the leaf itself: `paper` (cream page) and `night` (teal-900 page). The frame is always dark. This is not light/dark mode — it's one scene.
- One amber element per view. Inside a page that's the caret. Nothing else glows.
- Highlighters are pigment, not light: layered angled gradients, uneven radii, multiply on paper and screen on night. Five colors, `=={color}text==`. The *composites* sit at one perceived lightness with only hue varying (OKLCH L 0.845 / C 0.055 on paper, L 0.340 on night) — the tints in `tokens.css` are solved backwards through the blend mode, so a mark is found by its colour rather than read. The names in the markdown never change; only the values moved (August 2026, before there was content to freeze them).
- Motion: nothing between the tap and the text is ever animated. `--duration-instant` (90ms) or nothing.

## Voice in the interface

The Timber & Ink brand voice is first-person singular. **This app is the exception** — it has an audience of one, and that one wrote the copy. The chrome barely speaks: labels, not sentences. No "I", no "we", no personality in the buttons. The warmth is carried by the paper, the type, and the light. The podcast sign-off never appears anywhere in this app.

---

## Build order

**Phase 1 — the single-device notebook.** Everything below, no sync at all.

- ~~Real editor core.~~ **Done — CodeMirror 6.** It was evaluated and it wins on the one thing that mattered: `Decoration.replace` hides a marker *and* registers it as an atomic range, so the cursor steps over `**` in one move and backspace takes both asterisks. Writing that by hand on contenteditable is the spike's technique with more bugs. The grammar in `src/editor/markdown.ts` is the spike's, line for line; only the mechanism changed. `npm run check` asserts the two rules that quietly break — the syntax never showing, and every block height being a multiple of 28px.
- Four notebooks, the shelf screen, covers with brass plates and cream hairline edges.
- Capture, search, tags, pinning, checklists, the full formatting set.
- Export: a notebook or the whole shelf as a folder of `.md`.
- Then **live in it for a month before writing a line of sync code.** Every one of the seven apps failed at daily use, not at features. This is the phase that tells us whether ours will too.

**Phase 2 — sync and device pairing. Built.** Three devices against one Supabase project,
paired by a code and never by a login. `src/sync/` is the only place in the app that knows
a network exists, and it is imported by exactly three things: `main.tsx` to start it, the
Settings panel to configure it, and the rail's foot to read one word off it. The store, the
editor and every screen are written as though it were not there.

The shape, in one pass: pull the rows stamped at or after this device's cursor, decide each
one against what the two sides last agreed, apply everything inbound to IndexedDB *first*,
then push. Failing at any step leaves the device exactly as it was. Pictures go last and one
at a time — the text is the archive, and if the connection is only good enough for one of
them it should be the writing.

**Phase 3 — reordered, August 2026, and shorter than it was.**

The order now runs: the wide layouts (done), then sync (done), then the native question.
What was Phase 3 gets picked over rather than built wholesale:

- ~~**The weekly journal.**~~ **Built, August 2026** — decision 26. Step one, the digest, is done and needs nothing configured. Step two, the prose pass, is done and is off unless a key has been pasted in.
- **Resurfacing** — a quiet "from your archive" on open, no notifications. Still wanted, and the journal's collection is the closest thing to it that now exists.
- ~~**Entry dates and a calendar lens.**~~ **Done.** The rail carries a full month, any day opens its own pages, and the month opens whole with its pages beneath it and steps to past and future months. A lens, never a container — nothing is filed by date, it is only looked at that way.
- **The commonplace book import** — the ~97 quotes and 40 aphorisms in Word. On hold and possibly dropped; it was a one-time migration of an existing collection, not a capability, and it is only worth doing if resurfacing is.
- **A Sunday toggle for the journal** — automatic collection, once the manual path has been lived with. Deliberately not built: nothing in this app writes to your pages because a clock said so, and that rule should be broken on purpose or not at all.
- **Scheduled monthly export** — on hold. It was called the highest-value safety feature here, and the reasoning still holds: the realistic threat to this archive is loss, not intrusion. But an installed web app cannot write to iCloud Drive on a schedule, so on this stack it degrades to "offer the export on the first open of the month" and needs a tap. Manual export already covers the same ground. Revisit it if the native path is taken, where it becomes genuinely unattended.

**The native question, after sync.** Two concrete things now argue for it rather than one: the keyboard accessory bar, and unattended scheduled export. A real Apple app would also let the formatting strip dock above the keyboard on iOS while staying at the top of the page on the desktop.

---

## Known open items

- ~~**The name.**~~ **Settled, August 2026: it is Field Notes.** It was held open deliberately, to come from the thing once it had a shape, and the shape it took was a mark and a wordmark in the rail head. Written down here rather than left to arrive by asset. The four notebooks still include one *called* Field Notes; the app and one of its notebooks sharing a name is a little awkward and is not worth renaming either.
- **Colored highlights use a custom extension** (`=={forest}...==`). Plain `==` is the portable convention; the brace tag is readable but non-standard. Decide before there's a lot of content.
- **Export writes a small YAML frontmatter block** — the page id, notebook, created, updated, and any entry date, pin, pen or stock. Storage is still plain markdown; this is the one thing added on the way out, because a filename can't carry a created date and losing it would be worse. Every scalar is quoted unconditionally: a notebook named `No` is a boolean in any YAML 1.1 reader, and a title ending `.0` is a float. The id is what makes a restore an upsert rather than a second copy of everything. If the block turns out to be clutter in another editor, drop it and accept the loss — though the importer now leans on it, so the loss would be the round trip.
- **Export runs both ways now.** `src/lib/import.ts` reads a zip an export made, or any loose markdown, from a button in Settings beside the export ones. One build closed four holes at once: the monthly export is a backup that can actually be restored, the commonplace book has a door when it wants one, an Apple Notes migration has a path, and a rebuilt device can be fed from a folder instead of only from the mirror. The rules, argued in the level-up plan: upsert by id, never by filename — a file at the same or an older `updated` is skipped whole, which is what lets pairing after a restore reconcile instead of growing conflict copies; import is a local write like any other and knows nothing of the network; a file with no frontmatter becomes a new page with an invented envelope, honestly duplicated if imported twice, because there is no id to say otherwise. Importing over a local tombstone is the one place the stamp is *not* preserved — a deliberate resurrection gets `Date.now()`, or the mirror's tombstone would quietly win the next sync and the page would vanish twice. Notebooks arrive as names: a name the shelf has (case blind) is that notebook, one it hasn't is added from the palette. And the importer takes one trailing newline back off, because export put it there; a body that genuinely ended in one loses an invisible character, which is the smaller lie than growing one per round trip. `npm run check` proves the whole loop in `tests/roundtrip.mjs`.
- **Capture is a URL now.** `/new` and `/new/:notebook` create a page and land a live caret; `/today` appends a timestamped line to today's page — the most recently touched page `dayOf` puts on this square, or a fresh one when the day is empty — and puts the caret after the stamp. The notebook is taken by id or by name, case blind, and a word the shelf doesn't know falls back to the remembered notebook rather than failing a capture over an address. Both routes replace themselves in history, so back steps over the moment of creation. Everything in `src/lib/capture.ts` is an ordinary local write; a capture is deduplicated for a second so StrictMode's double mount and a double-tapped Shortcut file one page, not two. **The iOS half is untested and only the phone can test it**: whether a Shortcut opening `/today` lands in the installed app or bounces to Safari, and how the whole path times against Apple Notes — which is the measurement the native question (decision 9) is waiting on.
- ~~**The manifest says "Field Notes"** because a PWA needs *some* name on a home screen. That's a placeholder standing in for the undecided one, not a decision.~~ It is the name now, and the manifest was right by accident.
- **The felt pen is Grape Nuts now**, with Linotype Feltpen still named first for the machines where it's installed and Caveat behind it. 20px against Spectral's 17; the 28px line box is unchanged.
- **The type is vendored** — `public/fonts/`, latin and latin-ext woff2 of exactly what index.html used to pull from fonts.googleapis.com, and the CDN links are gone. An app whose editor has zero awareness a network exists should not get its *feel* from one: first paint on a fresh device with no network must not fall back to Georgia. The service worker caches `/fonts/` in the same cache the CDN used to fill, `scripts/vendor-fonts.mjs` regenerates the folder, and `npm run check` asserts both that the faces load and that nothing asks a font CDN for anything. One metric is ours now, not the font's: **Playfair Display carries ascent/descent overrides in its `@font-face`** (100%/25%, the font's own ~80/20 share boxed to 1.25em), because its natural ~1.36em metrics put a 30px box on the quote's 28px line and tipped the line box to 29 — the dot grid walking out from under a quote, visible only on machines whose rasterizer honours the full metrics. Owning the files is what made the fix possible; a CDN font's metrics are take-it-or-leave-it.
- **A table is a GFM pipe table, and three things ride in it that GFM has no word for.** Column width is the number of dashes in the delimiter row — already how an eye reads a hand-aligned table, entirely valid GFM, and no other editor has to know we meant anything by it. A merge across is a cell holding nothing but `<`, meaning "joined to the one on my left"; **a merge down is a cell holding nothing but `^`**, meaning "joined to the one above me". Both *are* conventions rather than standards, the same class of decision as `=={forest}`. The obvious alternative to `<` — an empty cell meaning merged, which is what MultiMarkdown does — costs the ability to leave a cell blank, and a spreadsheet needs blank cells far more often than merged ones; `^` is the same argument turned ninety degrees. The two compose, so a rectangle of any size is one cell: `<` across the block's own row, `^` through every row under it. **A cell whose whole writing is one of those two marks is escaped — `\<`, `\^` — because a block pasted out of a spreadsheet can legitimately contain either, and a paste that silently welds two cells together is the worst kind of surprise.** 
- **Alignment is not on that list, and used to be lost.** GFM already says it with colons in the delimiter row, and this reader counted the dashes and threw the colons away — so a table written in any other editor arrived here having quietly lost something the file plainly said, and there was no way to set it here either. It is read and written now, and the colons take the place of a dash each so a column keeps the width it was given whichever way its writing sits. It is the only thing in the table that is *less* private than it was.
- **The table is the one block that isn't decorated text.** Widths, merges and a wrapping cell are all things a row of independent lines can't do: the moment a cell runs to two lines, the cells beside it have no way to know. So the whole table is replaced by one atomic block widget drawing a real `<table>`, and every edit dispatches markdown back into the document so CodeMirror's history still owns undo. Two things this forces: `ignoreEvent` must stay `true`, exactly as for the picture plate, and `updateDOM` must keep the existing DOM — rebuilding it on each keystroke takes the caret out of the cell being typed in. Block decorations also can't come from a view plugin, so tables live in their own `StateField` while everything else stays in the plugin.
- **A `Table` is what a `<tr>` wants; every operation on it wants the other shape.** The rows hold only the cells that *begin* in them, which is what drawing needs and what the file writes. Adding a column, taking a row out and merging a rectangle all want the grid, where every position says which cell covers it — so `src/lib/table.ts` goes out to a grid, does the work there, and comes back. Nothing above it ever sees that shape, and it is the reason merging stopped being a direction (see below) rather than growing a second special case per direction.
- **A merge is a rectangle, never a direction.** It used to be "join this cell to the one on its right", which is exactly why it could only go one way: right-to-left, upward and downward were not *missing*, they were unsayable. A range picked from the right is the same three cells as one picked from the left, so the command takes a rectangle and "it only merges left to right" stops being a thing that can be true. A rectangle that would clip a merged cell in half grows until it holds every cell it touches whole, because a half-cell is not something the file can say.
- **Nothing redrew the rules unless the document changed, and most of what moves a cell isn't the document.** The rules are drawn from where the cells actually landed, so they are wrong the instant anything moves a cell — folding a column, turning a tablet, stepping the zoom dial, switching to the felt pen. None of those change a word, so none of them re-rendered the widget, and the table kept the shape it had until the page was closed and opened again. That is most of what "it doesn't look right until I do Ctrl+R" turned out to be, and the table is the only block on the leaf that can suffer from it *because* it is the only one drawing over itself. A `ResizeObserver` on the `<table>` redraws the rules and re-lays the grips; the widget disconnects it in `destroy`.
- **`render` used to refuse to write over the cell the caret was in, and that was the other half of it.** The rule was right for typing and wrong for everything else: take a row out from under the caret and the button holds the focus deliberately, so the cell being deleted is still `document.activeElement` when the table redraws — and it kept the deleted row's writing while the file said something else. Remove a column, merge a neighbour in: same. The file was correct every time; only the drawing lied, which is why closing the page and opening it again "fixed" it. The cell is written over like any other now and the caret is counted back into place by character offset. Typing is untouched, because a cell that has just sent its own text to the file already agrees with it and is never rewritten — which is also why the comparison has to be against the *trimmed* text, or a typed trailing space rewrites the cell under the caret on every keystroke.
- **The gap under a table is padding and never margin, and that is load-bearing.** CodeMirror measures a block widget by its element's own height, and an element's height excludes its margins — so `margin-bottom: 28px` on the table put every line *below* it 28px higher in the editor's coordinate space than it was on the screen. A press on the line under a table landed on the line under *that*, and a drag across it picked the wrong writing or none at all. Reported as "the mouse won't select text above or below a table", which is exactly what it looks like from the outside and has nothing to do with the mouse. It was not a Windows bug and never had been; it is deterministic everywhere and the suite simply never asked. The table is the only block decoration in the app (`block: true` appears once), so it is the only widget this can happen to — but the rule holds for the next one: **anything the editor measures must carry its spacing inside its own box.** `tests/spreadsheet.mjs` asserts it where it lives rather than through a drag: the offset between where the editor thinks a line is and where it actually is must be the same for every line on the page.
- **And a widget that changes size has to say so.** The height is measured once and remembered, so the controls bar appearing when a cell takes the caret moves everything below the table without the editor knowing. The `ResizeObserver` calls `view.requestMeasure()`, and it watches the host as well as the table — the bar is the host's child and does not resize the table inside it.
- **A table's rules are drawn over it, never set as borders.** A border takes up height, and one pixel between every row would walk the table off the 28px grid. Both hands are drawn into the SVG every time and CSS shows whichever pen the page is holding, so switching pens needs nothing to redraw. The felt hand's wander is seeded from the line's own index and never from a random number — a table that re-drew itself differently on every keystroke would shiver as you type.
- **The column grips are only as deep as the row they hang on.** Running them the full height of the table put an invisible strip over every cell they passed, and a click near a column edge started a drag instead of placing the caret — which looks exactly like the cell being dead. Which row a grip hangs on is asked of the grid, not of a `<tr>`: with merges going down as well, a row's own `<td>`s no longer start at column zero, and counting `colspan` along them put grips on seams that were not there.
- **Indent is two spaces a level, four levels deep**, hidden like every other marker and said again as padding. Two spaces is exactly what a nested markdown bullet list is, so `- ` nesting resolves correctly in any other editor. Ordered lists don't: CommonMark wants a child of `1. ` indented three spaces to clear the marker, and ours gives two, so another editor reads a nested numbered list as siblings. Four spaces would fix that and break something worse — a plain indented paragraph would become an indented code block, which changes what the text *is* rather than how it's grouped. Two spaces is the smaller lie. Revisit only if nested numbered lists turn out to matter during the month.
- **Tab always reports handled**, at the fourth level and at the first. Letting it fall through when there's nowhere left to go sends the focus out of the editor mid-sentence, which is a far stranger thing for a key to do than nothing. Escape blurs the editor, so the keyboard still has a way out.
- **All caps changes the letters, it doesn't mark them.** There is no markdown for "shouted" and inventing one would be a private convention in a file meant to open anywhere, so the text itself changes and undo is what takes it back. It toggles, which is the only way back once the caret has moved on.
- **Underline is the tag itself: `<u>text</u>`.** There is no markdown for it and both candidates for inventing one are taken — `__x__` is bold in CommonMark and `_x_` is italic — so this is the one thing every markdown reader already agrees about. `u` isn't a block tag, so it stays inline, the writing inside it is still parsed as markdown, and the line renders underlined anywhere that renders HTML at all. That makes it the *least* private of the three conventions in here, unlike `=={forest}` and the merge mark. Seven characters of syntax to hide instead of four; the mechanism doesn't care. It **nests**, and so now does the highlighter: both leave the run they wrap open rather than claiming it, so a second mark inside is still found and its markers are still hidden. They can afford to because nothing else in the grammar is looking for a `<`, an `=` or a `{` — there is nothing for an unclaimed span to be misread as. The underline always had to, because tapping U then B gives `<u>**a**</u>` and B then U gives `**<u>a</u>**` and both are two taps away; the highlighter turned out to need it for exactly the same reason, and until August 2026 `=={brass}**a**==` drew its asterisks and so did `**=={brass}a==**`. The marks that still claim their run — bold, italic, strike — do so because two of them on the same word is the one combination nothing in the tray produces in a single tap. It is drawn rather than decorated: a fine rule in ink, and with the felt pen one quick stroke — fattest in the middle, lifting to a thin tip on the right the way a pen leaves the paper. Not a wobble function, which draws a slow rough line and is the wrong gesture. Both are backgrounds, so the underline costs no height and the 28px grid never moves, and both are cloned across a line break so a phrase that wraps is underlined on both lines. The felt stroke's colour is baked into its data URI, because a background image is its own document and can't see `currentColor` — which is why there are two of them, one per stock, and why nothing else in the leaf needs that treatment.
- **Where a line sits is a brace tag: `{center}` or `{right}`.** This one *is* private, and it is the same class of decision as `=={forest}`: there is no markdown for alignment and nothing another editor would honour, so what it costs elsewhere is one legible word at the front of the line. It reads after the indent and before the block prefix, so `{center}## A heading` is both a heading and centred, and it is hidden and atomic like every other marker. Left is said by taking the tag off rather than by writing one, which is also what tapping the mark a second time does — a mark that can only be put on traps the line it was put on. It never goes near a table: a table is one block widget standing in for a run of lines, and a tag in front of any of them would take it apart.
- **A table's own width is one line above it, `{table 70}`, and only when it is narrower than the measure.** The other things a pipe table has no word for ride inside its own syntax because they could. This one can't: the delimiter row is the only place with a number in it, and its dashes already mean the columns' *shares*. Reading a total out of them as well would mean a table hand-aligned in another editor arrived here two thirds the size it was written at — a silent corruption of somebody else's file, which is a different and worse thing than a private convention. So the width goes on a line of its own, in the app's own brace-tag shape, and it is part of the table's replaced range rather than a paragraph in front of it. A table at full width — nearly all of them — is exactly the GFM it always was. The edge grip that drags it is the only grip allowed to run the table's full height: it hangs off the outer edge, past the last cell, so there is nothing underneath it whose clicks it could swallow.
- **The strip fits on a desk, and that is a promise it keeps.** Three marks were added to it — an underline and the two alignments — and they were paid for in a pixel of gap and a pixel of button padding rather than in a second row, which is the one thing the strip is not allowed to become. `npm run check` asserts it doesn't scroll at 1800px.
- **A highlight never spans a line break.** The grammar reads one line at a time, so an opening `=={brass}` on one line and its `==` on the next can never be hidden — which is exactly how four characters of markdown end up showing on the page. A selection across three lines becomes three highlights, one per line.
- **A mark is found by reading the line, never by looking at the selection's edges.** `applyHighlight` used to ask whether the characters just before and just after the selection were the markers, which is true in exactly one moment: the instant after the highlight was made, while its run is still selected. Click into the word afterwards and the same tap put a *second* opener inside the first — `=={brass}=={navy}bravo====` — which `[^=]+` cannot match, so the syntax landed on the page. Taking a colour off from anywhere but that one spot did nothing at all. Five of the six ordinary ways of pointing at a lit word were broken, and the working one was the one the person who wrote it would have tested. The patterns now live in one table in `src/lib/model.ts` and the tray reads the line with them, because the grammar that hides a marker and the command that writes one disagreeing about where a run begins *is* the bug.
- **A plain press lets go of whatever was selected before it, and two separate bugs were the reason.** The first: a press inside writing that is already selected is read by every browser as the start of a drag of that text, and the selection is held still until an HTML5 drag actually begins — a drag ending back inside itself changes nothing, so the second attempt to pick a phrase, which is what anyone does when the first pick was a word too long, quietly did nothing. The second is worse and needs no press inside anything: CodeMirror asks whether a press landed in the selection by measuring the **browser's** selection rectangles, and `isInPrimarySelection` answers `true` — inside — when the browser has no selection at all. So with a non-empty selection in state and no DOM range, *every* press on the page reads as the start of a text drag and no drag anywhere picks anything. That pairing is ordinary on Windows, where Chrome and Edge drop the selection when the editor loses the focus: glance at the page list, come back, and the note has stopped selecting. A plain click still worked, because the mouse-up path selects when a drag never began — which is exactly why the way round it was "click the line first, then select", and exactly how it was reported. Letting go first makes the question moot: the selection is empty when CodeMirror asks. What it costs is dragging text about with the mouse, which nothing in this app has ever advertised and which, on a page of writing, is mostly a way to move a paragraph somewhere by accident. Shift-click, double-click-drag, the right button and the picture plate's own drag are all untouched — the handler stands aside for a modifier, for a repeat click, for anything but button 0, and for anything CodeMirror never sees.
- **No press in the writing ever becomes a drag of it, and that is said once rather than worked around.** Letting go of the selection on mousedown covers the ordinary case, but the browser can decide *part way through a press* that this is a drag of text and fire `dragstart`, and CodeMirror's own handler then sets `dragging` on the live mouse selection — from that moment no amount of moving picks anything, which is what a dead drag actually is. Every other route ends up selecting once the pointer has gone ten pixels. Cancelling `dragstart` in the editor means `dragging` can never become true, whatever the browser thinks about DOM ranges. It stands aside for a `draggable` target, and a picture's plate is inside a widget whose `ignoreEvent` is true, so CodeMirror never sees that one anyway.
- **The second one is invisible on a Mac, and the test has to build the state by hand.** Headless Chromium and Safari both keep the DOM range across a blur, so nothing in a suite run here ever reaches the branch that answers `true`. `tests/spreadsheet.mjs` therefore removes the range itself — a fair thing to do for behaviour a real browser produces on its own, and the only way this class of bug gets caught anywhere but on the machine that suffers from it. Worth remembering the shape: **a green suite proves the paths your platform takes, not the ones your user's does.**
- **Enter closes a mark and opens it again.** Pressing it in the middle of a bold word used to leave `**` on both halves, because a run split across a line break can never be hidden. The run is now closed before the break and reopened after it, so what the eye sees is a bold word that happens to be on two lines. At the very edge of a run there is nothing to split — closing it there would leave `****` with no content between the markers — so the break moves outside the run instead, and the whole marked word goes down or stays up depending on which end the caret was at.
- **A marker never outlives its pair.** Markers are atomic, so backspace takes a whole `**` in one press; what it used to leave was the other one, with nothing to pair with and so nothing to hide it. Taking one now takes both, and the writing stays where it is, no longer marked. Emptying a run's writing takes the run for the same reason: `=={brass}==` has no content for the grammar to match and puts the colour's name on the page as text.
- **Inside a cell the browser is the editor, but it is not the historian.** Every key that wasn't Enter, Tab or a mark used to be stopped dead in the cell so it couldn't reach CodeMirror — ⌘Z with it. What ran instead was the browser's own contenteditable undo, which walked one character back out of one cell and left the file saying something else entirely; the document's history, which is the only thing that knows a row was deleted, was never asked. ⌘Z, ⇧⌘Z and Ctrl+Y now commit the cell and hand the key to CodeMirror, then put the caret back where it was.
- **Everything a spreadsheet does with the keyboard, a table now does too.** Up and down move between rows — a cell is one line by definition, so there was nowhere else for them to go and they went nowhere. Tab off the last cell adds a row instead of trapping the caret. Escape lets go of a picked range, and then of the table. Backspace on a range clears it. A range copies as tab-separated rows and a block pasted from Excel, Numbers or Sheets fills the cells it came from — `text/html` first, tabs and newlines behind it — instead of landing as one long string in one cell.
- **A range of cells is picked with a mouse or a pen, and deliberately not with a finger.** On a touch screen the same gesture is how the page is scrolled, and taking that away to gain a selection nobody can see themselves making is the wrong trade. A finger merges with the two merge controls instead, which need no gesture at all — which is also why merging stayed a pair of controls rather than folding entirely into the drag.
- **Inside a table cell, a mark is put on by hand and never by `execCommand`.** It picks its direction from the *computed* style, and the head row is already set heavy — so `execCommand('bold')` there read the text as bold and turned it off, leaving `<span style="font-weight: normal">`, which the file has no word for. The mark was dropped on the way back to markdown and the head cell un-bolded until the table next redrew. `execCommand('underline')` had the other half: one would go on and never come off. Two things about the cell that cost an hour and are worth keeping: a selection made by shift-arrowing from the end of a cell anchors *outside* the mark it covers, so the lookup has to consider what the range crosses and not only what it starts in; and `execCommand('insertHTML')` quietly does nothing when handed a range around a whole element, so the swap is a `replaceWith` and the `input` event that carries it back to the file is raised by hand.
- **A code span is `line-height: 0`.** A second font on the line puts its own box on the line, and Courier's baseline sits differently inside it than Spectral's — so the union of the two came to 29px and any line carrying a code span walked the dot grid a pixel out from under the writing. Zero takes the box out of the reckoning without touching the glyphs or the well behind them, which are drawn from the font size and not from this. The suite had measured the grid under every *block* and never with an inline mark on the line, which is why it went years unnoticed.
- **A mark with no word under the caret does nothing.** The tray now carries the blocks and the inline marks, so bolding a word on a phone is a tap rather than two asterisks typed by hand. Tapping **B** with nothing selected takes the word the caret is in; tapping it on an empty line is a no-op, deliberately. An empty pair of markers has no content between it, the grammar's `[^*]+` can't hide it, and four asterisks sitting on the page would break the rule that the syntax is never shown. Doing nothing is the smaller failure.
- **Pictures are markdown.** `![caption](images/<id>.<ext>){left|right|full 44}` — the placement says which side the writing runs down and the number is percent of the measure. The bytes live in Dexie beside the page and the export writes them at exactly that path, so the link resolves in any other editor. Floats wrap because CodeMirror's lines are ordinary sibling blocks; if that ever stops being true, the margin plate becomes a full-measure one.
- **A picture with transparency loses its frame.** Whether a plate gets a border and a shadow is worked out from the file when it arrives — an SVG, or a bitmap with real alpha, is drawn bare. It is not guessed from the extension, because a cut-out PNG looks exactly as wrong in a box as an SVG does.
- **`ignoreEvent` on the picture widget must stay `true`.** Letting CodeMirror see `mousedown` inside the plate makes it start a text selection, which stops the browser ever beginning the native drag. That regression is invisible in the UI and only shows up as "dragging does nothing".
- **Pairing is a paste, not a scan.** The architecture note said "a QR code or a recovery phrase" and this is the phrase. A QR would need an encoder to show it and a camera plus a decoder to read it — two dependencies and a permission prompt — to save a copy-paste that happens three times ever, on devices that already share a clipboard. Revisit only if pairing turns out to happen more often than it should.
- **The pairing code carries the vault key in the clear.** It is a ~250-character block that anyone holding can read and write the whole archive. That is the honest cost of having no account to recover: there is nothing else to prove you are you. It is shown only when asked for, behind a button that has to be pressed.
- **No end-to-end encryption, still.** Unchanged from the architecture note and worth restating now that there is actually a server: the realistic threat to this archive is loss, not intrusion. Server-side encryption at rest comes free; a lost key that makes the mirror unreadable would be a catastrophe bought to protect notes already decided not to be sensitive. Wrong trade.
- **Pictures ride as base64 in the `images` table, not in a storage bucket.** One transport and one row policy rather than two services with two ways of asking the same question — and the bucket's policy would have to answer the header question through a different code path that can't be tested the same way. The cost is real: base64 is a third larger than the bytes, and the free tier's database is 500MB. If the archive ever grows enough pictures for that to bite, the fix is a bucket, not a bigger row.
- **The pull cursor is `gte`, not `gt`, and widens rather than skips.** Applying a row twice is a no-op; missing one is not, so the boundary row is always re-read. The failure that shape has is a whole batch of rows sharing one stamp, which would leave the cursor nothing to advance to — hence `clock_timestamp()` in the trigger rather than `now()`, and hence the engine doubling its window rather than stepping past. It gives up loudly at 6400.
- **`Offline` means unreachable, and it is checked rather than assumed.** A browser reports a blocked request and an unreachable host as the same one-word `TypeError`, so the first version of this called both of them "offline — it will catch up" and a permanently broken setup got to look like weather. When a request fails to leave, the transport now asks a second, plainer question — same project, same anon key, no vault-key header — and what comes back separates the four cases that need quite different things done about them: no network, no project, no `pages` table, or a browser refusing to send `x-vault-key`. Only the first two are weather.
- **The band at the bottom of the phone: six goes, and the sixth was measured rather than argued.** Worth keeping the whole sequence, because the lesson is entirely about method. (1) `<meta name="theme-color">` — set perfectly, changed nothing. (2) The app was measuring itself short; `visualViewport.height`, then `window.innerHeight`. Both real bugs, both fixed, band survived. (3) The manifest's `theme_color`, on the argument that the strip is outside the web view where no document can reach — which would have meant one colour for the whole app forever. (4) The *canvas*: a background on `html`, moved by `setEdgeColor` to whatever is at the bottom of the screen. Genuinely right, and it changed nothing either. (5) **`body`** — on the reasoning that WebKit samples it rather than `html`. Also set, also not it. (6) **`#root`**, and this one was *measured*: a probe page painting `html` red, `body` blue and `#root` green, loaded on a real iPhone, comes back **green over the entire screen** — status bar strip included. iOS samples the topmost opaque background that spans the app, whichever element that happens to be. Every previous attempt had `--frame-bg` sitting on exactly that element, which is why the band was `#142a2b` for five rounds running and never moved no matter what else was corrected.

  The fix is a rule rather than another colour correction: **the outer elements carry the edge colour, the room moves inward.** `html`, `body` and `#root` are all driven by `setEdgeColor`; `--frame-bg` lives on `.app`, which is the innermost element that still covers the whole viewport and therefore the outermost one the system will never sample. The lantern wash moved to `.app::before` at `z-index: -1`, which paints above the room's own background and below every child.

  **And then the space, which was the same mistake wearing different clothes.**
  With the colour right, what was left was a wide empty band under the page
  foot. Same cause: iOS hands an installed app the screen less the status bar —
  894 of 956 on the phone, 712 of 744 on the iPad — leaves the rest at the
  foot, and *still* reports a 34px bottom inset for a home indicator that is
  sitting in that leftover rather than over the app. Padding for it reserved
  clearance from something the app never reaches, so the foot floated 116pt off
  the bottom: 20 of its own, 34 for an indicator that isn't there, and 62 of
  screen that was never ours. `--outside-bottom` is that leftover, measured in
  `viewport.ts` (the only place that can see `screen.height`), and
  `--safe-bottom` now subtracts it — capped at 120px, because in landscape
  `screen.height` keeps answering in portrait and the subtraction is nonsense.
  `--safe-bottom` is built from `--raw-inset-bottom` rather than from `env()`
  directly, which is what lets the suite substitute an inset a desktop browser
  will never report.

  `public/probe.html` is the probe, and it is kept deliberately. Six rounds of this were spent reasoning about a device nobody could look at; the next round should start by loading `/probe.html` on the phone and reading the colour off it.

  What finally cracked it was **four other apps.** Tally, the tea timer, the trivia deck and the classroom dashboard all fill the screen on the same phone, and their `body` rules say why: `min-height: 100vh` (or `100svh`), the insets carried as *padding on `body`*, and the app's own colour as `body`'s background. In those apps the strip cannot be a different colour from the content, because it is the same element painting both, and there is no moment at which a repaint could be missed. Ours had the app's colour on `html` and the frame's colour on `body`, and only `body` was ever read.

  So the frame moved down onto `#root` — which is the app, and covers exactly the viewport — leaving `html` and `body` free to be nothing but the edge colour. The lantern wash moved with it, from `body::before` to `#root::before`. Nothing inside the viewport changed; screenshots before and after are identical.

  **The measurement that misled all four earlier attempts is worth naming**, because it was correct and it pointed the wrong way. Settings' screen diagnostics on the phone: `innerHeight`, `visualViewport.height` and `clientHeight` all agreeing at 894 against a `screen.height` of 956. That is true, and the conclusion drawn from it — "the app fills the view exactly, so the strip is not ours to paint" — is also true. It just isn't the *question*. The strip not being ours to *lay out* says nothing about which of our elements the system samples to *colour* it. Two of the five attempts were spent on layout after that had already been proved fine.

  **And the test was green through every one of them.** `tests/editor.mjs` asserted the canvas colour by reading `document.documentElement` — the element that was already right. It now reads both and fails unless they agree. A test that checks the half you were looking at is how a bug survives four fixes.
- **A key going into a header is cleaned of whitespace, not trimmed of it.** An anon key is a JWT and a vault key is base64url, so neither can legitimately contain any — but both are pasted by hand, and one copied out of a display that wrapped it arrives with a newline *in the middle*, where `trim()` doesn't look. That newline never reaches the network: `fetch` refuses to build the headers and throws before it opens a socket, which from inside the catch block is indistinguishable from a host that isn't there. It cost an afternoon of blaming a Supabase project that was healthy the whole time. Cleaning takes out the invisible characters too — zero-width spaces and joiners, which `\s` does not match and which nobody can delete by hand because nobody can see them. An ellipsis is the one mark that is deliberately *kept*: it means the key is partial rather than damaged, and stripping it would turn an honest failure into a 401 nobody could explain, so it is named as truncation instead. Keys are now cleaned on the way in, on the way out of storage (so a device already paired with a damaged key heals itself rather than needing setting up again), and checked against what a header may actually hold before the network is blamed for anything.
- **A free-tier Supabase project pauses after a week of inactivity.** It shows up here as `Offline` in the rail's foot and nothing else — no blocked write, no lost keystroke — which is the whole point of the design, but it does mean the mirror can be quietly stale for as long as nobody notices. The monthly export is still the actual backup.
- **The model key is a third pasted key, and the hygiene for all three is one module now.** `src/lib/keys.ts` holds what `sync/pairing.ts` used to — cleaning whitespace out of the middle of a key rather than trimming its ends, naming the first character a header cannot hold, and keeping an ellipsis rather than stripping it so a *partial* key is reported as partial instead of as a 401 nobody can explain. It moved out of `src/sync/` because knowing what a header may hold is not knowledge about a mirror, and a third key that has nothing to do with syncing needed the same care. `pairing.ts` re-exports the four, so nothing that already asked it for them had to change.

- **A journal entry open on the desk while the same week is collected from the list will not see the new text.** The editor owns its document once created, so a write made underneath it is undone by the next keystroke. The in-page paths avoid this — *Collect this week again* and *Write it up* both dispatch into the editor, which also means CodeMirror's history owns undo and a prose pass you don't like is one ⌘Z away. The list's own **Collect last week** writes to Dexie and navigates, which is right in every case except the one where that entry is already the open page. **This is the same gap an inbound sync already has** and it is not a new one; the fix for both is the same rule — reload the open page when the stored row moves and the editor has nothing unsaved — and it is worth doing once, for both, rather than twice.

- **The prose pass sends the whole week, and says so.** Once, in Settings, beside the key. There is no per-send confirmation, because a line that appears every time is a line nobody reads by the third week.

- **The leaf draws no scrollbar. Amended October 14: nor does anything else** — see the October 14 section; the next sentence is the history of when the leaf was the only one.
  **The leaf draws no scrollbar, and it was the only surface in the app that drew none.** It was the only scroller that had never been given a hand, so a page long enough to overflow got whatever the operating system draws — a light grey slider down the right-hand edge of a cream leaf, and the same light grey down a night one, which made it the one thing on the page that never matched the stock it stood on. Tinting it to the stock was the obvious fix and is half a fix: a bar the colour of the paper is still a bar, and the leaf is the surface where nothing but the writing is allowed to be — no chrome bar, no banner, no syntax. Nothing is lost by taking it away: a wheel, a trackpad and a finger are the three ways this app is ever scrolled and none of them touches the slider, and the overflow itself is untouched. The frame is the opposite case and keeps its bar — the manager and the sheet scroll on their own rather than through `.scroll`, so they were drawing the system's grey too, and they now borrow the columns' cream-on-transparent hand rather than growing a second one. It takes **both** hands to say: Firefox reads `scrollbar-width`, Safari and Chromium read only `::-webkit-scrollbar`. `npm run check` asserts the gutter is zero *and* both declarations, because the gutter alone is a free pass on any platform drawing overlay bars — headless Chromium is one, and the control probe beside the assertion reports its width so a vacuous pass says so out loud.

- **The iOS keyboard accessory bar** — the up/down arrows and the Done tick — cannot be removed from a web app. It's the strongest concrete argument for the native path and should be weighed at the end of Phase 1. It's also the reason the formatting row sits at the top of the page rather than docked above the keyboard: two bars stacked on the keyboard would be worse than one bar at the top. If the accessory bar ever goes, the strip should move down.

---

## Where the build actually is

Phase 1 stands up end to end: the shelf and four covers, notebook lists with pinning,
the leaf editor, search, tags, trash with 30-day tombstones, export, and an installable
shell. It's been through two rounds on a real phone and now carries the tablet and
desktop layouts.

Phase 2 stands up too. **Three** files in the app call `fetch` and no others may:
`src/sync/transport.ts`, `src/weather/open-meteo.ts` and `src/writeup/anthropic.ts`. The
rule that used to read "nothing in `src/` talks to a network" now reads: a network lives
in a leaf module named for the service it talks to, nothing above it knows, and every
failure it can have costs nothing that was written. Grep for `fetch(` before believing
otherwise — four calls in those three files are correct (the transport carries a second,
plainer probe that tells no-network from a refused header; it is argued in the open
items), and a call in any fourth file is a regression until it is argued for here.

The third one is the journal's prose pass, and it is the only place in the app where page
text leaves the device to anyone but the user's own Supabase. It runs on a key pasted into
Settings and held in localStorage on that device — never in the pairing code, never on the
mirror — and it does nothing at all until that key exists and the line beside it has been
agreed to. `open-meteo.ts` argues at length that a key in a client build is a key in
public, "which would have meant a server, for weather"; that is still true of weather and
does not generalise to this. A key typed into one device by the one person who uses the
app, deletable in a tap, is not in public.

`npm run check` drives a real browser and is the fastest way to know nothing has
rotted: **515 assertions in six files**, all green. `tests/editor.mjs` has 277 covering the editor,
the grid, indent, tables and how wide they sit, the calendar, the keyboard, zoom, the
three widths, the folding columns, the safe-area bands, the bottom edge of the screen,
the underline, line alignment, the notebook manager (recolouring included), the
self-hosted type, the book-dot hairline, pictures, the tray, the capture routes,
the dial's first-run default, the rail head, and every path the shell names actually
resolving — which is not cosmetic: the icons are precached with `addAll`, which rejects
atomically, so one 404 there is a worker that never installs and an app that has quietly
lost its offline capability with nothing on screen to say so.
`tests/spreadsheet.mjs` has 65, and it asks one question over and over: **does the
drawing agree with the file** — after a row goes, after a column goes, after a merge
across and a merge down and a block merged both ways, after a paste out of Excel, and
after something that moves a cell without changing a word. It runs on a desk, on a
tablet and on a phone, because the three answer differently: only the desk has a mouse
to pick a range with and a modifier to add a column on the other side, and the phone is
where the control bar has to scroll rather than wrap. It also carries the mouse itself —
a drag across two lines, a drag backwards, a second drag started inside the first — which
is where "the mouse refuses to highlight text" was hiding, out on the page and nothing to
do with tables at all. The rule it was written to: *a test that only ever builds
something up will not find the bugs in taking it apart*, which the diagnostic harness
suggested in August 2026 and which this is the first gate to actually follow.
`tests/sync.mjs` has 64, in two halves — the reconciler's truth table and the pairing
code run on node with nothing around them, and then two real browsers are driven
against a fake mirror held inside the test file, through pairing, a page crossing, a
picture crossing byte for byte, the mirror vanishing mid-sentence, a mirror that is
reachable but refuses the vault header, both devices editing the same page while
apart, a deletion crossing, and unpairing. `tests/weather.mjs` has 43 — the code lookup and
the family map on node, checked against each other so the word and the drawing can never
disagree, and then a browser told where it is by Playwright, driven against a weather
service faked in the test file: the glyph, its accessible name, a clear night drawing a
moon rather than a sun, and a reading cached before `isDay` existed still rendering a
line. `tests/journal.mjs` has 33 — what a week reads as, on node, over `src/lib/digest.ts`,
which has no Dexie and no clock in it for exactly that reason; then a browser for the two
things most likely to be wrong. The reserved notebook's migration is exercised by
**deleting the row out from underneath the app and making it put the row back**, because
a fresh install passes that test whether or not the migration works. And a week is
collected twice, to prove one entry. `tests/roundtrip.mjs` has 33 — two browser
contexts standing in for two devices: the first is written in and exports the shelf,
the second is brand new, imports the zip, and has to end up holding the same archive
byte for byte, twice over to prove the upsert. A backup that has never been restored
is not a backup; this is the restore, run on every check.

**Running it needs two terminals and, the first time, a toolchain.** `npm run
build && npm run preview` in one, `npm run check` in the other — the suite drives
a real browser against the built app on `localhost:4173`. Playwright is a global
install (`npm i -g playwright && playwright install chromium`), deliberately, so
it isn't a dependency of the app.

Three things about that were learned the hard way in August 2026 and are worth
having written down:

- **The suite could never have passed on a Mac until now, and nobody knew.** Every
  shortcut in it was written `Control+…`. CodeMirror binds `Mod-`, which resolves
  to **Cmd** on macOS and Ctrl everywhere else — so on this machine `Control+End`
  moved nothing, the next line of typing landed in the middle of the previous one,
  and twelve assertions failed several steps later complaining about scrambled
  text. They are `ControlOrMeta+…` now, which is Playwright's own word for the
  platform's modifier and matches `Mod-` exactly. **The "365 assertions, all
  green" this file used to claim was true on some other machine.** A green suite
  that has only ever been green somewhere else is worth about as much as a backup
  that has never been restored.
- **A module that is meant to run on node must write its own imports with `.ts` on
  them.** Node's resolver does not guess extensions, and type-stripping erases
  `import type` before the resolver ever sees it — which is the only reason
  `sync/reconcile.ts` gets away with a bare specifier. `lib/digest.ts`,
  `lib/calendar.ts`, `lib/model.ts` and `sync/pairing.ts` carry them for that
  reason. `allowImportingTsExtensions` is on in tsconfig and Vite resolves them
  identically, so nothing else has to care.
- **Node lives in `~/.local/node` on the laptop**, not in `/usr/local`, because
  installing it there wanted an admin password and putting it in the home folder
  did not. `~/.zshrc` puts it on the PATH. Nothing about the project depends on
  where it is.

`npm run diagnose` is a second harness with a different question. `check` proves a
mark goes **on**: select a word, tap B, see it bold. What it never did was go *back*
to a mark already there, or press Enter through the middle of one — and that is where
every glitch found in August 2026 was hiding. Six of them, all invisible to 224 green
assertions, because each one only appears on the second visit to a piece of writing.
The rule it suggests is worth keeping: **a test that only ever builds something up
will not find the bugs in taking it apart.** It runs a browser the same way `check`
does and is not part of it, so it can be pointed at whatever is currently suspect
without the shape of a regression gate.

**Sync runs against a real project now.** August 2026: three devices paired and
carrying the same pages. That settles the load-bearing half `tests/sync.mjs` could
never reach — PostgREST does populate `request.headers` the way `vault_of()` assumes,
so the row policy works and the whole no-account design stands up outside the fake
mirror. The rest of the engine was already proven against that mirror; this was the
half that needed a server.

Two smaller things about it are still only *probably* right, and both want time
rather than another test:

- **The stamp trigger under a bulk first sync.** `clock_timestamp()` rather than
  `now()` is what stops several hundred pages pushed in one transaction from sharing
  one stamp and leaving the cursor nothing to advance past. A first sync of a few
  pages does not exercise it. The engine widens its window rather than skipping and
  gives up loudly at 6400, so the failure would be visible — but it has not happened
  yet, which is not the same as it working.
- **A conflict in the wild.** The truth table is proven on node and two real browsers
  are driven through a divergence against the fake mirror, but nothing has yet gone
  wrong between the actual three devices. The first real conflict copy is worth
  looking at properly when it appears.

Two things are built but unproven, because only daily use proves them:

- **The iOS keyboard.** Two rounds on a real phone found two separate moves: iOS
  scrolls the document (a fixed body stops that) *and* scrolls the visual viewport
  (it doesn't). `src/lib/viewport.ts` positions the app at `visualViewport.offsetTop`
  and sizes it to `visualViewport.height`, so it covers exactly what can be seen.
  `npm run check` feeds that handler the numbers iOS reports, which proves our
  reaction; only the phone can prove iOS reports them.
  **Only while a keyboard is up. The rest of the time the app is not sized at
  all — in a browser as well as installed.** `#root` is pinned `top: 0;
  bottom: 0` inside a body that is already `position: fixed; inset: 0` — the
  viewport itself, whatever the device thinks that is. Nothing measures
  anything, so nothing can disagree. Whatever a browser holds back at the foot
  is `--browser-bottom`, which pads what has something to tap in it rather
  than shortening the app. See decision 25.

  What that does *not* fix is the strip iOS keeps for itself. Measured on a
  real iPad, the web view is handed 712pt of an available 744 — `innerHeight`,
  `visualViewport.height` and `clientHeight` all agree on 712, and `#root` and
  `body` both reach it. The app is not short; the viewport is, and the 32pt
  outside it is the system's to paint. It fills it from the page's own
  **canvas** — `html`'s background, or `body`'s when `html` hasn't got one —
  so that is what follows whatever is at the bottom of the screen: the leaf's
  stock on a page, the list's foot when the list is the window, the frame's
  teal everywhere else. The band stops reading as a band because it stops
  being a different colour.

  That was `<meta name="theme-color">` until August 2026, and then `html`, and
  the answer turned out to be `body` — WebKit samples `body` for that strip.
  See the open item above; it is the fifth go and the first one that moves the
  element the system was actually reading. Four sibling apps that never had the
  band are what settled it: their `body` background simply *is* the app's
  colour.

  That took three goes to see. The band of frame under the app on an iPad came
  first from `visualViewport.height` being short of the home indicator, then
  from `window.innerHeight` being short as well; `100dvh` would only have been
  a third number with an opinion. The mistake each time was treating it as a
  measurement problem. It was a structural one: two independent height
  calculations that had to agree, and no reason they would. An iPhone reports
  them equal, which is why only the tablet ever showed it.
- **The felt pen** falls back to Caveat everywhere Feltpen isn't installed.
- **A positional selector in a test is a trap that springs later.** Three sync
  assertions found the sync state as "the first `.meta` in the panel card",
  which was true until a panel was added above it — and then two failed and one
  *passed for the wrong reason*, reading the journal's copy and correctly not
  finding the word "offline" in it. That last one is the dangerous shape: a
  green assertion pointed at the wrong element. The status line carries
  `data-sync-state` now. A false pass is worse than a failure, because nothing
  tells you about it.

- **The prose pass has never been run against the real API.** Every failure it
  can have is handled and none of them touch the page — a refused key, an empty
  answer and an unreachable host all leave the entry exactly as it was — but
  the shape of a good answer has only been reasoned about. It is also the one
  place in the app that calls a service which can change under it, and the one
  place that costs money.
- ~~**`npm run check` has not been run over any of it.**~~ **It has now, and it
  is green.** Node had to be installed first — see the note below, which is
  worth reading before the next machine.

August 2026 added three things: the weather says the sky in a drawing rather
than a word, the rail head carries the mark and a typed name, and the journal
collects a week. What is left of the original list is unchanged.

And then a fortnight of daily use on a Windows machine at work found the table,
which is the first part of this app to have been properly *used* rather than
demonstrated. Nothing it turned up was a missing feature; all of it was the
difference between a thing that works once and a thing that works the second
time you come back to it. A merge that was a direction rather than a rectangle.
A drawing that told the truth until something was taken out of it. Rules that
were only ever redrawn by a keystroke. A mouse that appeared to refuse to
select text and was in fact starting a drag. Every one of them invisible to a
green suite, and every one of them the first thing a person meets. The lesson
is the one the diagnostic harness already wrote down and this is the first gate
to follow: a test that only ever builds something up will not find the bugs in
taking it apart.

The next move is still not a feature. It's the month.

## How to work in this repo

Ship small and often — feel comes from fifty revisions, not one big build. When a choice is between beautiful and instant, instant wins; the slowness in this brand is aesthetic, never latency. When something in this file turns out to be wrong, say so plainly and change it here rather than working around it.


## October 7, 2026 design decisions

Joshua authorized a whole-app design implementation, then publication and routine decisions. The authoritative record is `docs/design-implementation.md`, with current release and next steps in `00_START_HERE.md`. Keep the woodland/postal/puffin identity, cream paper, handwritten accents, and original saved writing/images. Routine actions are icon-only with accessible names; headings, actual content, field labels, consent, and consequential confirmations remain clear. New distinctive icon artwork is deferred.

Workshop is the sole visible home for plans and their images. Hide both seeded and custom-ID notebooks named Workshop or The Workshop from the shelf without deleting their stored records. Preserve explicit legacy capture links and ordinary Workshop writing. Plans use meaningful paper sections and accurate nested lists, merged tables, plain links, and diagrams; editing retains existing conflict and save safeguards.

Weather remains expanded at the top of the dashboard, immediately below its header, with five days visible on phones and seven on desktop. The right notebook page now shows Events for the day. On our desk items appear only as tags below, with short excerpts of attached notes, and every active item remains listed. Reminders sit beside the notebook on desktop. Other priorities use content-driven heights and related side-by-side cards. Selecting an existing project page with no Status must save the displayed Active default, not an empty value. Verify save and refresh using disposable local data.

Current design production release is v29, deploy `6ac695ab037b3190e98a0413`; no Git commit or push was made. The source checkout already contained substantial prior work and is preserved. A later Git deployment can replace the manual release; consult the start file before shipping.
