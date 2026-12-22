import assert from 'node:assert/strict'
import {execSync} from 'node:child_process'
import {mkdirSync} from 'node:fs'
const {chromium,webkit}=await import(execSync('npm root -g').toString().trim()+'/playwright/index.mjs')
const base=process.env.FIELD_NOTES_TEST_ORIGIN || 'http://127.0.0.1:5220', out=process.env.FONT_MODE==='original'?'/tmp/field-type-proof/controls':'/tmp/field-release-controls'
mkdirSync(out,{recursive:true})
const screens={
 today:'.board-screen',calendar:'.field-calendar',day:'.agenda-layout',event:'.event-detail',series:'.event-detail',
 compose:'.event-compose',reminders:'.reminders-room','reminder-page':'.reminder-leaf',siena:'.siena-board',
 settings:'.settings-sections',notebook:'.listcol',page:'article.leaf','work-note':'article.leaf',journal:'article.leaf',
 workshop:'.workshop-reference',work:'.notebook-desk',plan:'.plan-paper','plan-edit':'article.leaf',review:'.review-screen',
 theology:'.theology-screen',doctrine:'.study-screen',reference:'.reference-screen',devotional:'.devotional-paper',
 weather:'.board-weather-card',search:'.search-screen',archive:'.siena-archive',trash:'.trash-app',tag:'.route-tag .app',
 'quick-widget':'.quick-note-dialog','connection-consent':'.chrome-title','connection-return':'.review-screen',
}
const b=await (process.env.ENGINE==='webkit'?webkit:chromium).launch()
try {
  for(const width of process.env.WIDTH?[Number(process.env.WIDTH)]:process.env.ENGINE==='webkit'?[390]:[390,1440]){
    const c=await b.newContext({viewport:{width,height:900},isMobile:width<500,hasTouch:width<500,reducedMotion:'reduce'})
    await c.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort())
    const p=await c.newPage(),errors=[]
    p.setDefaultTimeout(8500);p.on('pageerror',e=>errors.push(e.message))
    const go=async screen=>{
      const params=new URLSearchParams({screen,...(process.env.FONT_MODE?{fonts:process.env.FONT_MODE}:{})})
      await p.goto(base+'/tests/field-icon-preview.html?'+params)
      await p.locator(screens[screen]).first().waitFor()
    }
    const check=async(label,screenshot=false)=>{
      const faults=await p.evaluate(()=>{
        const shown=e=>{const s=getComputedStyle(e);return e.getClientRects().length&&s.display!=='none'&&s.visibility!=='hidden'&&!e.closest('[hidden]')}
        const text=e=>[...e.childNodes].map(n=>{
          if(n.nodeType===Node.TEXT_NODE)return n.textContent
          if(!(n instanceof HTMLElement)||!shown(n)||n.matches('.sr-only,.visually-hidden'))return ''
          return text(n)
        }).join(' ').replace(/\s+/g,' ').trim()
        const faults=[]
        for(const mark of document.querySelectorAll('.title-chevron,.notebook-switcher-chevron,.pill-room-caret')) if(shown(mark)) faults.push('visible disclosure mark: '+mark.classList)
        for(const control of document.querySelectorAll('button,a[href],summary,[role=menuitemradio]')){
          if(!shown(control)||control.closest('.cm-content,.study-paper,.reference-document,.siena-item-body'))continue
          const label=text(control)
          if(/^[‹›⌄▾⋯…]+$|^\.{3}$/.test(label))faults.push('glyph only: '+label)
          const glyphs=[...control.querySelectorAll('svg.fn-icon,.colors-glyph')].filter(shown)
          if(label&&glyphs.length&&!control.closest('.quick-note-menu'))faults.push('icon + label: '+label)
        }
        for(const select of document.querySelectorAll('.approved-application select')){
          if(shown(select)&&getComputedStyle(select).appearance!=='none')faults.push('picker decoration: '+(select.ariaLabel||select.id||select.value))
        }
        return faults
      })
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),label+' overflows')
      if(faults.length) console.log('FINDINGS',width,label,JSON.stringify(faults))
      if(screenshot) {
        await p.evaluate(()=>document.fonts.ready)
        await p.screenshot({path:`${out}/${process.env.ENGINE??'chromium'}-${width}-${label}.png`})
      }
      return faults.length
    }
    let findings=0
    for(const screen of Object.keys(screens)){
      await go(screen)
      findings+=await check(screen)
      console.log('ROUTE',width,screen)
    }
    await go('today')
    if(process.env.FONT_MODE==='bundled'){
      await p.evaluate(()=>document.fonts.ready)
      assert.match(await p.locator('.board-header .study-script').evaluate(el=>getComputedStyle(el).fontFamily),/Grape Nuts/)
      assert.match(await p.locator('.board-header .study-serif').evaluate(el=>getComputedStyle(el).fontFamily),/Playfair Display/)
      const bundled=await p.evaluate(async()=>{
        const script=await document.fonts.load('32px "Grape Nuts"','Field')
        const serif=await document.fonts.load('32px "Playfair Display"','NOTES')
        return [script,serif].every(faces=>faces.length>0&&faces.every(face=>face.status==='loaded'))
      })
      assert.ok(bundled,'Both embedded fonts load with the actual wordmark text')
    }
    if(process.env.FONT_MODE==='original'){
      const title=p.getByRole('heading',{name:'Field Notes',exact:true})
      const mark=title.getByRole('img',{name:'Field Notes'})
      await mark.waitFor()
      assert.equal(await mark.evaluate(async img=>{await img.decode();return img.naturalWidth}),801)
      assert.ok((await mark.boundingBox()).width >= 145,'Approved wordmark fits the header')
      if(width>=1200) assert.ok(await p.evaluate(()=>document.querySelector('.board-header h1').getBoundingClientRect().bottom+8 <= document.querySelector('.today-board').getBoundingClientRect().top),'Desktop wordmark has breathing room above tiles')
      findings+=await check('study08-home',true)
      await go('calendar')
      const today=p.getByRole('region',{name:'Selected day agenda'}).getByRole('heading',{name:'Today'})
      await today.waitFor()
      assert.match(await today.evaluate(el=>getComputedStyle(el).fontFamily),/^TimberInkScript/)
      findings+=await check('study08-calendar',true)
      await go('today')
    }
    const more=p.getByRole('button',{name:'More',exact:true})
    const up=p.getByRole('button',{name:'Add',exact:true})
    await more.click()
    const rooms=p.getByRole('dialog',{name:'Go to',exact:true})
    await rooms.getByRole('link',{name:'From Siena',exact:true}).waitFor()
    findings+=await check('navigation-menu',true)
    await rooms.getByRole('button',{name:'Manage notebooks',exact:true}).click()
    await p.getByRole('dialog').waitFor()
    findings+=await check('manage-notebooks',true)
    await p.keyboard.press('Escape')
    await more.click()
    await rooms.getByRole('button',{name:'Colors',exact:true}).click()
    await p.getByRole('dialog').waitFor()
    findings+=await check('colors')
    await p.keyboard.press('Escape')
    await more.click()
    await rooms.getByRole('button',{name:'Ask Siena',exact:true}).click()
    await p.getByRole('dialog',{name:'Ask Siena',exact:true}).waitFor()
    await p.getByText('Request preview',{exact:true}).click()
    findings+=await check('request-preview')
    await p.keyboard.press('Escape')
    await up.click()
    const chooser=p.getByRole('menu',{name:'Add',exact:true})
    await chooser.getByRole('menuitem',{name:'Quick note',exact:true}).waitFor()
    findings+=await check('add-menu',true)
    await chooser.getByRole('menuitem',{name:'Quick note',exact:true}).click()
    const draft=p.getByRole('textbox',{name:'Quick note',exact:true})
    await draft.fill('Fictional draft for release review')
    const choose=p.getByRole('button',{name:/^Choose notebook:/})
    await choose.click()
    findings+=await check('filing-menu',true)
    await p.keyboard.press('Escape')
    assert.equal(await draft.inputValue(),'Fictional draft for release review')
    await choose.click()
    await p.getByRole('menuitemradio',{name:'Church',exact:true}).click()
    assert.equal(await draft.inputValue(),'Fictional draft for release review')
    await p.getByRole('button',{name:'Done',exact:true}).click()
    await draft.waitFor({state:'hidden'})
    await go('page')
    const style=p.getByRole('button',{name:'Style',exact:true})
    await style.click()
    const tray=p.getByRole('toolbar',{name:'Style',exact:true})
    await tray.waitFor()
    for(const tools of ['Text','Insert','Appearance']){
      await tray.getByRole('button',{name:tools+' tools',exact:true}).click()
      findings+=await check('format-'+tools.toLowerCase(),true)
    }
    await style.click()
    await p.getByRole('button',{name:'Page options',exact:true}).click()
    await p.getByRole('button',{name:/^Find in page/}).waitFor()
    findings+=await check('page-options',true)
    await p.getByRole('button',{name:/^Find in page/}).click()
    findings+=await check('find-in-page')
    await go('plan')
    await p.locator('.plan-title-button').click()
    await p.getByRole('menuitem',{name:'Print / Save PDF',exact:true}).waitFor()
    findings+=await check('plan-menu',true)
    await go('compose')
    await p.getByText('Add details',{exact:true}).click()
    findings+=await check('event-compose-details',true)
    await go('event')
    await p.getByRole('button',{name:'More event actions',exact:true}).click()
    await p.getByRole('menu',{name:'Event actions'}).waitFor()
    findings+=await check('event-options',true)
    await go('reminders')
    await p.getByRole('button',{name:'Edit Pick up tung oil',exact:true}).click()
    await p.getByRole('textbox',{name:'Reminder',exact:true}).waitFor()
    findings+=await check('reminder-editor',true)
    await go('reminder-page')
    await p.getByText('Reminders',{exact:true}).first().waitFor()
    await p.locator('.reminder-create > summary').click()
    await p.locator('.reminder-page-form').waitFor()
    findings+=await check('notebook-reminder-form')
    await go('doctrine')
    await p.evaluate(async()=>{
      const {installStudySource}=await import('/src/theology/store.ts')
      const source='# Source text\n# Daily Readings\n## Sample topic\n### Week 1\n#### DAY 1\n##### Fictional reading\n\nA quiet page leaves room to find a new connection. These words are a fictional study fixture.\n'
      const edition=await installStudySource(new TextEncoder().encode(source),{title:'Sample reading',filename:'sample-audit.md'})
      if(!edition.sections.some(s=>s.reading)) throw Error('Synthetic doctrine fixture did not load')
    })
    await p.getByRole('button',{name:'Study actions',exact:true}).click()
    await p.getByRole('button',{name:'Save original Markdown',exact:true}).waitFor()
    findings+=await check('study-actions',true)
    await go('settings')
    for(const caption of ['Journal','Advanced','About the Apple Calendar connection','About the work calendar connection','About this connection','First-device setup instructions']){
      const summary=p.locator('summary').filter({hasText:caption}).first()
      if(await summary.count()) await summary.click()
    }
    findings+=await check('settings-disclosures',true)
    assert.deepEqual(errors,[])
    console.log('REVIEW',width,Object.keys(screens).length,'routes plus 18 opened controls and states;',findings,'findings')
    if(!process.env.SURVEY) assert.equal(findings,0)
    await c.close()
  }
} finally { await b.close() }
