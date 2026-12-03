/* December 3: the agenda's month, wider, and no week number.

   Joshua's mock of the agenda on his desk: the week number gone from the
   gutter, and the docked month grown into the room the date's padding held.
   The events do not move: the month grows by exactly what the date column
   gives up. The notebook's docked month keeps its own size, and the month
   grid's name, a switch rather than a menu, wears no chevron.
   BASE=http://127.0.0.1:5188 node tests/agenda-month.mjs */
import assert from 'node:assert/strict'
import { execSync } from 'node:child_process'
const { chromium } = await import(`${execSync('npm root -g', { encoding: 'utf8' }).trim()}/playwright/index.mjs`)
const BASE = process.env.BASE ?? 'http://127.0.0.1:5188'
const b = await chromium.launch()
let checks = 0
const ok = (v, m) => {
  assert.ok(v, m)
  checks++
}
const eq = (a, e, m) => {
  assert.equal(a, e, m)
  checks++
}
/* width → [month column, where the events begin] */
for (const [width, dock, band] of [
  [1600, 312, 372],
  [1100, 254, 314],
]) {
  const ctx = await b.newContext({ viewport: { width, height: 900 } })
  await ctx.route('**/*', (r) => (new URL(r.request().url()).origin === BASE ? r.continue() : r.abort()))
  const p = await ctx.newPage()
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.goto(`${BASE}/day/2026-12-03`)
  await p.locator('.agenda-day[data-day="2026-12-06"]').waitFor()
  const m = await p.evaluate(() => {
    const box = (s) => document.querySelector(s)?.getBoundingClientRect()
    const panel = box('.agenda-layout .month-panel')
    const days = [...document.querySelectorAll('.agenda-layout .month-panel .heat-day')].map((e) =>
      e.getBoundingClientRect(),
    )
    return {
      week: document.querySelectorAll('.agenda-week').length,
      sunday: document.querySelector('.agenda-day[data-day="2026-12-06"]').classList.contains('week-start'),
      panel: Math.round(panel.width),
      date: Math.round(box('.agenda-day[data-day="2026-12-06"] .agenda-date').left),
      band: Math.round(box('.agenda-day[data-day="2026-12-06"] .agenda-band').left),
      inside: Math.max(...days.map((d) => d.right)) <= panel.right,
    }
  })
  eq(m.week, 0, `${width}: no week number in the gutter`)
  ok(m.sunday, `${width}: a Sunday still starts the week's divider`)
  eq(m.panel, dock, `${width}: the docked month is ${dock}px`)
  eq(m.date, dock, `${width}: the date sits right against the month`)
  eq(m.band, band, `${width}: the events begin where they always did`)
  ok(m.inside, `${width}: every day of the month sits inside its column`)

  await p.goto(`${BASE}/calendar/2026-12`)
  await p.locator('.month-toggle').waitFor()
  eq(await p.locator('.month-toggle .title-chevron').count(), 0, `${width}: the month's name wears no chevron`)
  eq(await p.getByRole('button', { name: 'Next month' }).count(), 1, `${width}: and keeps its ‹ ›`)

  if (width >= 1200) {
    await p.goto(`${BASE}/n/field-notes`)
    await p.locator('.board-sidebar.notebook-month .month-panel').waitFor()
    const nb = await p.evaluate(() => {
      const panel = document.querySelector('.board-sidebar.notebook-month .month-panel').getBoundingClientRect()
      const day = document.querySelector('.board-sidebar.notebook-month .heat-day span').getBoundingClientRect()
      return { right: panel.right, day: Math.round(day.width) }
    })
    eq(nb.day, 27, `${width}: the notebook's month keeps its own size`)
  }
  eq(errors.length, 0, `${width}: no page errors (${errors.join('; ')})`)
  await ctx.close()
}
await b.close()
console.log(`PASS agenda-month: ${checks} checks`)
