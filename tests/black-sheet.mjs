/* December 3: the note section is one black sheet, and a day opened from a
   notebook goes back to the notebook.

   Joshua's recording: clicking into an empty notebook to start a page
   changed the right side — a floating card on the notebook's colour became
   a different card on a different ground. Now the empty sheet and the open
   page are the same box, the same black, with no card, no shadow and no dot
   grid, and the fold mark does not move.

   And a date tapped in the notebook's month opens the agenda; ← goes back
   to the notebook, not up to the month grid. A day opened from inside the
   calendar still goes up to its month.
   BASE=http://127.0.0.1:5188 node tests/black-sheet.mjs */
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
for (const width of [1920, 1280]) {
  const ctx = await b.newContext({ viewport: { width, height: 900 } })
  await ctx.route('**/*', (r) => (new URL(r.request().url()).origin === BASE ? r.continue() : r.abort()))
  const p = await ctx.newPage()
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  const look = () =>
    p.evaluate(() => {
      const box = (s) => {
        const e = document.querySelector(s)
        if (!e) return null
        const r = e.getBoundingClientRect(),
          cs = getComputedStyle(e)
        return {
          rect: [r.x, r.y, r.width, r.height].map(Math.round).join(','),
          bg: cs.backgroundColor,
          image: cs.backgroundImage,
          shadow: cs.boxShadow,
          radius: cs.borderRadius,
        }
      }
      return {
        desk: box('.desk'),
        sheet: box('.empty-leaf') ?? box('.leaf'),
        fold: box('.fold-mark')?.rect,
        content: box('.cm-content'),
      }
    })

  /* An empty notebook, then the page a click on it starts. */
  await p.goto(BASE + '/n/hearth')
  await p.waitForTimeout(1200)
  const before = await look()
  eq(before.desk.bg, 'rgb(0, 0, 0)', `${width}: the desk is black`)
  eq(before.sheet.bg, 'rgb(0, 0, 0)', `${width}: the empty sheet is black`)
  eq(before.sheet.image, 'none', `${width}: the empty sheet has no dot grid`)
  eq(before.sheet.shadow, 'none', `${width}: the empty sheet is not a card`)
  await p.locator('.empty-leaf').click()
  await p.waitForURL(/\/p\//)
  await p.locator('.cm-content').waitFor()
  await p.keyboard.type('A line')
  await p.waitForTimeout(400)
  const after = await look()
  eq(after.sheet.rect, before.sheet.rect, `${width}: the open page is the same box as the empty sheet`)
  eq(after.sheet.bg, 'rgb(0, 0, 0)', `${width}: the open page is black`)
  eq(after.sheet.shadow, 'none', `${width}: and not a card, even holding the caret`)
  eq(after.sheet.radius, '0px', `${width}: with square corners`)
  eq(after.content.image, 'none', `${width}: the writing has no dot grid`)
  eq(after.fold, before.fold, `${width}: the fold mark does not move`)

  /* A day from the notebook's month, and back. */
  const home = new URL(p.url()).pathname
  await p.locator('.notebook-month .heat-day').filter({ hasText: /^15$/ }).first().click()
  await p.waitForURL(/\/day\//)
  await p.getByRole('button', { name: 'Up', exact: true }).click()
  await p.waitForURL((u) => u.pathname === home)
  ok(true, `${width}: ← from a day opened in a notebook returns to the notebook`)

  /* The month's own view keeps its parent. */
  const month = new URL(p.url()).pathname
  await p.locator('.notebook-month .heat-day').filter({ hasText: /^15$/ }).first().click()
  await p.waitForURL(/\/day\//)
  await p.goto(BASE + '/calendar')
  await p.waitForTimeout(800)
  await p.goto(BASE + '/day/2026-12-15')
  await p.waitForTimeout(800)
  await p.getByRole('button', { name: 'Up', exact: true }).click()
  await p.waitForURL(/\/calendar\/2026-12$/)
  ok(month !== '', `${width}: a day reached inside the calendar still goes up to its month`)

  eq(errors.length, 0, `${width}: no page errors (${errors.join('; ')})`)
  await ctx.close()
}
await b.close()
console.log(`black-sheet: ${checks} assertions passed`)
