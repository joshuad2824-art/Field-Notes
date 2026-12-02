/* December 2: one app colour, today's Siena notes on Today, and Coming up on a desk only.
   BASE=http://127.0.0.1:5188 node tests/app-color-today.mjs */
import assert from 'node:assert/strict'
import { execSync } from 'node:child_process'
const { chromium } = await import(`${execSync('npm root -g', { encoding: 'utf8' }).trim()}/playwright/index.mjs`)
const BASE = process.env.BASE ?? 'http://127.0.0.1:5188'
const b = await chromium.launch()
const local = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const today = local(new Date()), tomorrow = local(new Date(Date.now() + 86400000))
for (const [name, viewport] of [['phone', { width: 390, height: 844 }], ['ipad', { width: 744, height: 1133 }], ['desk', { width: 1440, height: 900 }]]) {
  const ctx = await b.newContext({ viewport, hasTouch: viewport.width < 1200 })
  await ctx.route('**/*', r => new URL(r.request().url()).origin === BASE ? r.continue() : r.abort())
  const p = await ctx.newPage(); const errors = []; p.on('pageerror', e => errors.push(e.message))
  await p.goto(BASE + '/'); await p.waitForTimeout(600)
  await p.evaluate(async ([today, tomorrow]) => {
    const { db, changed } = await import('/src/lib/db.ts')
    const now = Date.now(), day = 86400000
    await db.events.bulkPut([
      { id: 'fx-a', title: 'Staff meeting', date: today, startTime: '09:00', endTime: '10:00', created: 1, updated: 1 },
      { id: 'fx-b', title: 'Tomorrow thing', date: tomorrow, startTime: '09:00', created: 1, updated: 1 },
    ])
    const item = (id, title, created) => ({ id, type: 'message', title, body: title + ' body', created, updated: created, notebook: 'field-notes' })
    await db.sienaItems.bulkPut([item('s-today', 'A note for today', now - 60000), item('s-old', 'A note for yesterday', now - day), item('s-older', 'An older note', now - 5 * day)])
    changed()
  }, [today, tomorrow])
  await p.goto(BASE + '/'); await p.waitForTimeout(1200)
  const coming = await p.locator('.board-day h2', { hasText: 'Coming up' }).count()
  const siena = await p.locator('.board-siena').innerText()
  console.log(name, 'coming up:', coming, '| siena has today:', siena.includes('A note for today'), '| yesterday:', siena.includes('yesterday'), '| older:', siena.includes('older'))
  if (name === 'desk') assert.equal(coming, 1); else assert.equal(coming, 0)
  assert.ok(siena.includes('A note for today') && !siena.includes('yesterday') && !siena.includes('older'))

  // The colour bar on Today sets the app's colour.
  const wash = () => p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--th-wash').trim())
  await p.locator('.pill-room').click(); await p.getByRole('button', { name: 'Colors' }).click()
  await p.getByRole('dialog', { name: 'App colors' }).waitFor()
  await p.getByRole('dialog', { name: 'App colors' }).getByRole('button', { name: 'Rust' }).click()
  await p.waitForTimeout(300)
  const todayWash = await wash()
  await p.keyboard.press('Escape')
  for (const r of ['/settings', '/calendar', '/from-siena', '/search', '/reminders']) {
    await p.goto(BASE + r); await p.waitForTimeout(500)
    assert.equal(await wash(), todayWash, `${r} wears the app colour`)
  }
  await p.goto(BASE + '/n/field-notes'); await p.waitForTimeout(500)
  assert.notEqual(await wash(), todayWash, 'a notebook keeps its own cover')
  console.log(name, 'app colour', todayWash, 'reaches every room; notebook keeps its own')
  await p.goto(BASE + '/settings'); await p.waitForTimeout(600)
  await p.goto(BASE + '/'); await p.waitForTimeout(800)
  assert.deepEqual(errors, [])
  await ctx.close()
}
await b.close(); console.log('PASS')
