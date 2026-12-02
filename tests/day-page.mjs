/* The day, whole (December 1, fifth pass): Timepage's day page.
   BASE=http://127.0.0.1:5188 node tests/day-page.mjs */
import assert from 'node:assert/strict'
import { execSync } from 'node:child_process'
const { chromium } = await import(`${execSync('npm root -g', { encoding: 'utf8' }).trim()}/playwright/index.mjs`)
const BASE = process.env.BASE ?? 'http://127.0.0.1:5188'
const local = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const day = (n) => local(new Date(Date.now() + n * 86400000))
const today = day(0)
const browser = await chromium.launch()
try {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
  const dates = Array.from({ length: 14 }, (_, i) => day(i))
  await ctx.route('**://api.open-meteo.com/**', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify({
    current: { temperature_2m: 48, weather_code: 2, is_day: 1 },
    daily: { time: dates, temperature_2m_max: dates.map(() => 52), temperature_2m_min: dates.map(() => 34), weather_code: dates.map(() => 2),
      precipitation_probability_max: dates.map(() => 20), sunrise: dates.map(d => `${d}T07:24`), sunset: dates.map(d => `${d}T17:12`),
      uv_index_max: dates.map(() => 2.6), wind_speed_10m_max: dates.map(() => 11.4), wind_direction_10m_dominant: dates.map(() => 200),
      relative_humidity_2m_max: dates.map(() => 82), relative_humidity_2m_min: dates.map(() => 41) } }) }))
  await ctx.addInitScript(() => localStorage.setItem('field-notes.place', JSON.stringify({ lat: 36.15, lon: -95.99, label: 'Tulsa, Oklahoma', chosen: true })))
  const page = await ctx.newPage()
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.goto(`${BASE}/`)
  await page.waitForTimeout(600)
  await page.evaluate(async () => {
    const { db, changed } = await import('/src/lib/db.ts')
    const { isoDay } = await import('/src/lib/format.ts')
    const t = isoDay()
    const ev = (id, title, extra) => ({ id, title, date: t, created: 1, updated: 1, ...extra })
    await db.events.bulkPut([
      ev('dp-all', 'Advent begins', { calendarTarget: 'Family' }),
      ev('dp-a', 'Staff meeting', { startTime: '09:00', endTime: '10:00' }),
      ev('dp-b', 'Overlapping call', { startTime: '09:30', endTime: '10:15' }),
    ])
    await db.pages.put({ id: 'dp-old', notebook: 'field-notes', body: '# A year back\nSame date.', created: 1, updated: 1, pinned: 0, entryDate: `${Number(t.slice(0, 4)) - 1}${t.slice(4)}` })
    changed()
  })
  await page.goto(`${BASE}/day/${today}`)
  await page.locator(`[data-day="${today}"]`).waitFor()

  // The month beside the timeline steps by swiping; it has no arrows.
  await page.locator('.agenda-month-label').click()
  await page.locator('.month-panel.is-open').waitFor()
  assert.equal(await page.locator('.month-panel').getByRole('button', { name: 'Previous month' }).count(), 0)
  assert.equal(await page.locator('.month-panel').getByRole('button', { name: 'Next month' }).count(), 0)
  // Its day heading opens the day whole.
  await page.locator('.month-panel-day h3 button').click()
  await page.locator('.day-page.is-open').waitFor()
  const box = await page.locator('.day-page.is-open').boundingBox()
  assert.deepEqual([box.x, box.y, box.width, box.height], [0, 0, 390, 844], 'the day is the whole screen on a phone')
  await page.keyboard.press('Escape')
  await page.waitForTimeout(300)
  assert.equal(await page.locator('.day-page.is-open').count(), 0)

  // The empty part of a row opens the day too.
  await page.locator(`[data-day="${today}"] .agenda-band`).click({ position: { x: 300, y: 4 } })
  await page.locator('.day-page.is-open').waitFor()
  const sheet = page.locator('.day-page')
  assert.equal(await sheet.locator('h1').innerText(), 'TODAY')
  assert.deepEqual(await sheet.locator('.day-tile-title').allInnerTexts(), ['Advent begins'], 'all-day events are tiles')
  assert.equal(await sheet.locator('.event-row-title').count(), 2, 'timed events are the schedule')
  assert.match(await sheet.locator('.day-earlier').innerText(), /A YEAR AGO[\s\S]*A year back/i, 'the same date a year ago')
  const weather = await sheet.locator('.day-weather').innerText()
  for (const word of ['52°', 'Tulsa', 'SUNRISE', '7:24 AM', 'SUNSET', '5:12 PM', 'UV INDEX', 'WIND', 'SSW', 'HUMIDITY', '41–82%'])
    assert.ok(weather.toUpperCase().includes(word.toUpperCase()), `weather shows ${word}`)

  // The schedule laid on the hours, overlapping events side by side.
  await sheet.getByRole('button', { name: 'Lay the schedule on the hours' }).click()
  const blocks = sheet.locator('.day-block')
  assert.equal(await blocks.count(), 2)
  const [a, b] = [await blocks.nth(0).boundingBox(), await blocks.nth(1).boundingBox()]
  assert.ok(b.x >= a.x + a.width, 'overlapping events share the hour side by side')
  assert.ok(b.y > a.y, 'a later start sits lower')
  await sheet.getByRole('button', { name: 'Lay the schedule on the hours' }).click()

  // A swipe to the left is the next day, to the right the one before.
  const swipe = (dx) => sheet.evaluate((el, dx) => {
    const t = (x) => new Touch({ identifier: 1, target: el, clientX: x, clientY: 400 })
    el.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, touches: [t(200)], changedTouches: [t(200)] }))
    el.dispatchEvent(new TouchEvent('touchend', { bubbles: true, touches: [], changedTouches: [t(200 + dx)] }))
  }, dx)
  await swipe(-150)
  await page.waitForFunction(() => document.querySelector('.day-page h1')?.textContent?.startsWith('Tomorrow'))
  await swipe(150)
  await page.waitForFunction(() => document.querySelector('.day-page h1')?.textContent?.startsWith('Today'))
  assert.deepEqual(errors, [])
  console.log('PASS day page: no month arrows, opened from the month and a row, whole screen, tiles, schedule, hours, on this day, weather, swipe, Escape')
} finally {
  await browser.close()
}
