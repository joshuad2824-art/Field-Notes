import assert from 'node:assert/strict'
import { execSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
const { chromium } = await import(`${execSync('npm root -g', { encoding: 'utf8' }).trim()}/playwright/index.mjs`)
const base = process.env.BASE ?? 'http://127.0.0.1:5219'
assert.ok(['127.0.0.1', 'localhost'].includes(new URL(base).hostname), 'Fictional data only')
const output = '/tmp/field-calendar-design'
mkdirSync(output, { recursive: true })
const browser = await chromium.launch()
try {
  for (const width of [320, 390, 768, 1440]) {
    const context = await browser.newContext({viewport: {width, height: width < 500 ? 844 : 980}, hasTouch: width < 1024})
    await context.route('**/*', r => new URL(r.request().url()).origin === base ? r.continue() : r.abort())
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    await page.goto(base)
    const read = () => page.evaluate(async () => {
      const { db } = await import('/src/lib/db.ts')
      return db.events.toArray()
    })
    await page.evaluate(async () => {
      const { db } = await import('/src/lib/db.ts')
      await db.events.bulkPut([
        {id:'preview-local', title:'Morning workshop', date:'2026-12-28', startTime:'09:30', created:1, updated:1},
        {id:'preview-next', title:'January walk', date:'2027-01-01', startTime:'10:00', created:1, updated:1},
      ])
    })
    const before = await read()
    await page.goto(base + '/calendar/2026-12')
    const controls = page.getByRole('navigation', {name:'Calendar views'})
    const dock = page.getByRole('navigation', {name:'Primary navigation'})
    const toggle = dock.getByRole('button', {name:'Calendar views', exact:true})
    const choose = async (name) => { await toggle.click(); await controls.getByRole('button', {name, exact:true}).click() }
    const calendar = page.getByRole('main', {name:'Calendar', exact:true})
    const background = locator => locator.evaluate(el => getComputedStyle(el).backgroundColor)
    const black = 'rgb(0, 0, 0)'
    assert.equal(await background(calendar), black)
    assert.equal(await background(page.locator('html')), black)
    assert.equal(await page.locator('.month-controls').count(), 0)
    await dock.getByRole('link', {name:'Today', exact:true}).waitFor()
    await dock.getByRole('link', {name:'Notebooks', exact:true}).waitFor()
    await choose('Heatmap')
    await page.getByRole('button', { name: /2026-12-28/ }).click()
    const agenda = page.getByRole('region', {name:'Selected day agenda'})
    await agenda.getByText('Morning workshop').waitFor()
    await toggle.click()
    await page.screenshot({path:`${output}/heatmap-${width}.png`})
    await page.keyboard.press('Escape')
    await choose('Full month')
    assert.equal(await page.getByRole('button', {name:'2026-12-28', exact:true}).getAttribute('aria-pressed'), 'true')
    await page.screenshot({path:`${output}/month-${width}.png`})
    await choose('Week')
    assert.equal(await page.locator('.field-week-card').count(), 7)
    assert.notEqual(await background(page.locator('.field-week-card').first()), black)
    await page.locator('.field-week').getByText('January walk').waitFor()
    await page.screenshot({path:`${output}/week-${width}.png`})
    if (width < 1024) {
      await calendar.evaluate(el => {
        const position = (x) => new Touch({identifier:1,target:el,clientX:x,clientY:180})
        el.dispatchEvent(new TouchEvent('touchstart',{touches:[position(190)],bubbles:true}))
        el.dispatchEvent(new TouchEvent('touchend',{changedTouches:[position(100)],bubbles:true}))
      })
    } else {
      await calendar.hover()
      await page.mouse.wheel(124, 0)
    }
    await page.waitForURL('**/calendar/2027-01')
    await toggle.click()
    assert.equal(await controls.getByRole('button', {name:'Week', exact:true}).getAttribute('aria-pressed'), 'true')
    await page.keyboard.press('Escape')
    await choose('Day agenda')
    await page.waitForURL('**/day/2027-01-04')
    if (width === 1440) {
      await page.getByRole('button', {name:'Month grid'}).click()
      await page.waitForURL('**/calendar/2027-01')
      await toggle.click()
      assert.equal(await controls.getByRole('button', {name:'Full month'}).getAttribute('aria-pressed'),'true')
      await page.keyboard.press('Escape')
      assert.equal(await page.getByRole('button', {name:'2027-01-04', exact:true}).getAttribute('aria-pressed'),'true')
    }
    await page.goto(base + '/settings')
    await page.getByRole('radio', {name:'Pine', exact:true}).click()
    await page.locator('.field-color-choice').filter({hasText:'Pine'}).waitFor()
    assert.equal(await page.getByRole('radio', {name:'Pine', exact:true}).getAttribute('aria-checked'), 'true')
    await page.getByRole('button', {name:'Notebook preview'}).click()
    await page.getByLabel('Sample notebook page').waitFor()
    await page.getByRole('button', {name:'Calendar preview'}).click()
    await page.getByLabel('Sample calendar').waitFor()
    assert.equal(await background(page.locator('.settings-app')), black)
    assert.equal(await background(page.getByLabel('Sample calendar')), black)
    assert.notEqual(await background(page.locator('.field-specimen-event')), black)
    await page.locator('#settings-colors').scrollIntoViewIfNeeded()
    await page.screenshot({path:`${output}/appearance-${width}.png`})
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
    assert.deepEqual(await read(), before, 'Switching views and previews must not change events')
    assert.deepEqual(errors, [])
    await context.close()
    console.log(`PASS at ${width}px: selected date, cross-month week, named controls and appearance samples`)
  }
} finally { await browser.close() }
