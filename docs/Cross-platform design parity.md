# Field Notes cross-platform design parity

The approved iOS build 13 (native reference `61d9878`) establishes the shared
visual identity: final Timber Ink Script 2 Italic and Serif Regular, original
wordmark, black surrounding surfaces, selective colored cards, and the minimal
icon-first dock. Fonts must match the owner-supplied files by SHA-256. Do not
redraw, substitute, or add tracking for the script; keep the established UI,
editor and calendar numeral faces in their roles. Functional controls must have
accessible names and keyboard focus; no decorative chevrons, three-dot or
boxed-external-arrow controls; one visible cue per action.

**Release invariant (owner decision December 22):** keep the web version aligned
with the iOS app for use on Mac and Windows. A change to shared typography,
colors, layout language or control styling is not complete until both web and
native candidates are compared, and the release state is explicitly recorded
for each. Device-specific navigation and layouts can differ where useful:
retain desktop docked calendar and notebook panes, pointer/keyboard controls,
mobile touch gestures and native widgets. Do not force desktop chores into a
phone layout or require the phone to imitate desktop windows.

Before any shared design release:
- Compare the actual candidate against the last approved reference at equivalent
  viewport sizes; include home, all calendar views, notebooks, day and event
  detail/compose, St. John, Workshop, Theology/readers, settings, Quick Note,
  formatting, and nested menus. Verify exact loaded font faces and no clipping.
- Exercise capture, save, return navigation, existing content and date rollover
  on synthetic records. Verify calendar visibility preferences stay intact.
- Test phone, tablet and desktop web; check native iPhone and iPad builds and
  widgets for relevant native changes. Never use real personal data as fixtures.
- Record the exact Git revision, web deployment and native build number; verify
  each separately. A private TestFlight upload is not a web update. If only one
  target can be released, mark the other as pending and continue within scope.
- Publish only the authorized release and fonts; no test artifacts or private
  data in public source or deployment. Maintain separate release permissions.

Local release check: launch a loopback-only dev server against unpaired fictional
browser contexts, then `BASE=http://127.0.0.1:5188 npm run check:web-parity`.
Also inspect the actual compiled `dist` in a separate browser context, including
its exact packaged font hashes and a synthetic quick-note save/reload.


## December 30 browser candidate

The approved mobile calendar refinement carries forward the existing shared
design rules with one new typography detail: display-serif roles use the
exact owner Script numerals, while serif letters, functional calendar/UI
digits and editor content retain their roles. The original font binaries
remain unchanged.

The web app now adapts this design to touch tablets and smaller browser
windows. A month and compact agenda share portrait, while landscape
pairs the compact timeline with the selected day; the calendar chooser stays
in the floating dock. Day rows use complete, readable title/time summaries
with full details on selection. Mouse-only compact windows retain accessible
month stepping and keyboard PageUp/PageDown/Home. Wide desktop keeps its
established docked month, notebook context and pointer-first layout; the web
agenda does not restore week numbers. The notebook shelf is not a background
card, and tablet content scrolls under the floating dock.

Calendar visibility uses the same reversible device-local preference as the
native calendar. Explicit positive placeholder flags are hidden by default;
the Settings > Calendars switch can restore them. Older unknown events stay
visible. This is presentation only: no calendar records, sync schedule,
network snapshot permissions or service configuration are changed.

Native WidgetKit sharing, iOS status-bar/safe-area treatment and native app
packaging are platform-specific and do not belong in the web bundle. The
browser's existing notebook black sheet and existing PWA icon remain intact.

Candidate tests: loopback dev server + `npm run check:web-parity`. This includes
the wire/filter and all viewport fixtures, input and rotation, floating dock,
and original desktop/phone checks. Build with `npm run build`, serve locally
with `npm run preview -- --host 127.0.0.1 --port 5519`, then run
`BASE=http://127.0.0.1:5519 node tests/web-dist-parity.mjs` for package font
hashes, actual Script glyph rendering, local fictional Quick Note persistence
and default filter preference. Service worker cache version is v63.
Production publication must be verified separately against the merged Git
revision and ready Netlify deploy, not inferred from this candidate.
