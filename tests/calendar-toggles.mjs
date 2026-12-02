/* December 2: each calendar can be switched off in Settings → Calendar, and is
   then gone from Today, the month and the day (with the timeline beside it) — and back again.
   BASE=http://127.0.0.1:5188 node tests/calendar-toggles.mjs */
import assert from 'node:assert/strict'
import { execSync } from 'node:child_process'
const { chromium } = await import(`${execSync('npm root -g', { encoding: 'utf8' }).trim()}/playwright/index.mjs`)
const BASE = process.env.BASE ?? 'http://127.0.0.1:5188'
const b = await chromium.launch()
const local = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const today = local(new Date())
for (const [name, viewport] of [['phone', { width: 390, height: 844 }], ['desk', { width: 1440, height: 900 }]]) {
  const ctx = await b.newContext({ viewport, hasTouch: viewport.width < 1200 })
  await ctx.route('**/*', (r) => (new URL(r.request().url()).origin === BASE ? r.continue() : r.abort()))
  const p = await ctx.newPage()
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.goto(BASE + '/')
  await p.waitForTimeout(600)
  await p.evaluate(async (today) => {
    const { db, changed } = await import('/src/lib/db.ts')
    await db.events.bulkPut([
      { id: 'ct-j', title: 'Lumber run', date: today, startTime: '09:00', created: 1, updated: 1 },
      { id: 'ct-f', title: 'Family supper', date: today, startTime: '18:00', calendarTarget: 'Family', created: 1, updated: 1 },
    ])
    changed()
  }, today)

  const shows = async (route, scope) => {
    await p.goto(BASE + route)
    await p.waitForTimeout(900)
    const text = await p.locator(scope).first().innerText()
    return { joshua: text.includes('Lumber run'), family: text.includes('Family supper') }
  }
  const views = [['Today', '/', '.app'], ['month', '/calendar', '.app'], ['day', `/day/${today}`, '.app']]
  for (const [view, route, scope] of views)
    assert.deepEqual(await shows(route, scope), { joshua: true, family: true }, `${name} ${view} shows both calendars`)

  // Switch Family off in Settings.
  await p.goto(BASE + '/settings')
  await p.waitForTimeout(600)
  const family = p.getByRole('switch', { name: 'Family' })
  assert.equal(await family.getAttribute('aria-checked'), 'true')
  await family.click()
  assert.equal(await family.getAttribute('aria-checked'), 'false')
  for (const [view, route, scope] of views)
    assert.deepEqual(await shows(route, scope), { joshua: true, family: false }, `${name} ${view} hides Family`)

  // It holds across a reload, and comes back when switched on.
  await p.reload()
  await p.waitForTimeout(900)
  await p.goto(BASE + '/settings')
  await p.waitForTimeout(600)
  assert.equal(await p.getByRole('switch', { name: 'Family' }).getAttribute('aria-checked'), 'false')
  await p.getByRole('switch', { name: 'Family' }).click()
  for (const [view, route, scope] of views)
    assert.deepEqual(await shows(route, scope), { joshua: true, family: true }, `${name} ${view} shows Family again`)
  console.log(name, 'Family off: gone from Today, the month and the day; on: back')
  assert.deepEqual(errors, [])
  await ctx.close()
}
await b.close()
console.log('PASS')
