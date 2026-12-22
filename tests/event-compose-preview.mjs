import assert from 'node:assert/strict'
import { execSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'

const { chromium } = await import(execSync('npm root -g').toString().trim()+'/playwright/index.mjs')
const base = (process.env.FIELD_NOTES_TEST_ORIGIN || 'http://127.0.0.1:5219')
const out = '/tmp/field-calendar-design'
mkdirSync(out, { recursive: true })
const browser = await chromium.launch()
try {
  for (const width of [320, 390, 1440]) {
    const context = await browser.newContext({viewport:{width,height:844},hasTouch:width<500})
    await context.route('**/*', r => new URL(r.request().url()).origin === base ? r.continue() : r.abort())
    const p = await context.newPage()
    await p.goto(base+'/calendar/2026-12')
    const dock = p.getByRole('navigation',{name:'Primary navigation'})
    await dock.getByRole('button',{name:'Calendar views',exact:true}).click()
    await p.getByRole('navigation',{name:'Calendar views'}).getByRole('button',{name:'Full month',exact:true}).click()
    const agenda = p.getByRole('region',{name:'Selected day agenda'})
    assert.deepEqual(await agenda.evaluate(el => {
      const {borderTopWidth,borderRadius,boxShadow} = getComputedStyle(el)
      return [borderTopWidth,borderRadius,boxShadow]
    }),['0px','0px','none'])
    await p.getByRole('button',{name:'2026-12-28',exact:true}).click()
    if (width === 390) await p.screenshot({path:out+'/Field-Notes-Continuous-Agenda.png'})
    await p.getByRole('button',{name:'New event',exact:true}).click()
    const form = p.locator('.event-form')
    await form.getByRole('heading',{name:'New event'}).waitFor()
    assert.equal(await form.locator('details[open]').count(),0)
    assert.match(await form.locator('summary').first().innerText(),/December 28|Dec 28/)
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),true)
    if (width === 390) await p.screenshot({path:out+'/Field-Notes-New-Event.png'})
    await form.getByRole('textbox',{name:'Title',exact:true}).fill('Sample design check')
    await form.getByRole('combobox',{name:'Apple Calendar',exact:true}).selectOption('Family')
    assert.equal(await form.locator('.event-calendar-chip > span').innerText(),'Family')
    await form.locator('summary').first().click()
    await form.getByLabel('Start time').fill('09:30')
    await form.getByLabel('End time').fill('10:30')
    await form.locator('summary').last().click()
    await form.getByLabel('Location').fill('Workshop')
    await form.getByRole('textbox',{name:'Note optional',exact:true}).fill('Fictional test')
    await form.locator('summary').last().click()
    await p.getByRole('button',{name:'Save event',exact:true}).click()
    await p.getByRole('heading',{name:'Sample design check',exact:true}).waitFor()
    const record = await p.evaluate(async () => {
      const {db} = await import('/src/lib/db.ts')
      return (await db.events.toArray()).find(e => e.title === 'Sample design check')
    })
    for (const [key,value] of Object.entries({calendarTarget:'Family',date:'2026-12-28',startTime:'09:30',endTime:'10:30',location:'Workshop',note:'Fictional test'})) assert.equal(record[key],value)
    console.log('PASS agenda seam and event creation at '+width+'px')
    await context.close()
  }
} finally { await browser.close() }
