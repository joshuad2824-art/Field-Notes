import assert from 'node:assert/strict'
import {execSync} from 'node:child_process'
import {mkdirSync} from 'node:fs'
import {referenceFixtures} from './fixtures/reference-documents.mjs'
const {chromium}=await import(execSync('npm root -g').toString().trim()+'/playwright/index.mjs')
const base=process.env.FIELD_NOTES_TEST_ORIGIN||'http://127.0.0.1:5220'
const out='/tmp/fn-owner-font-matrix'
mkdirSync(out,{recursive:true})
const b=await chromium.launch()
const psNames={["TimberInkScript"]:'TimberInkScript2-Italic',["TimberInkDisplay"]:'TimberInkSerif-Regular'}
const script='TimberInkScript', serif='TimberInkDisplay'
const roles={
 today:[['.board-date strong',script],['.board-date span',serif],['.quick-note-open strong',script],['.quick-note-open strong span',serif],['.board-month h2',script],['.board-month h2 .study-year',script],['.board-theology h2',script],['.board-today-schedule h2',script]],
 event:[['.event-detail h1',serif]],series:[['.event-detail h1',serif]],compose:[['.event-title-field input',serif]],'edit-event':[['.event-title-field input',serif]],
 'field-notebook':[['.list-title .notebook-switcher-label',script]],notebook:[['.list-title .notebook-switcher-label',script]],page:[['.tools-switcher .notebook-switcher-label',script],['.cm-content','ui']],
 work:[['.st-john-desk .notebook-switcher-label',script],['.work-schedule h2',serif],['.work-actions h2',serif],['.work-brief h2',serif],['.work-notes h2',serif],['.work-resources h2',serif]],
 'work-note':[['.tools-switcher .notebook-switcher-label',script],['.cm-content','ui']],
 workshop:[['.workshop-reference-header h1',script],['.workshop-reference-title strong',serif]],plan:[['.plan-title-button',serif]],'plan-edit':[['.cm-content','ui']],
 theology:[['.theology-heading h1',script],['.theology-card h2',serif]],doctrine:[['.study-topbar h1',serif]],reference:[['.study-topbar h1',serif]],'reference-mbc':[['.study-topbar h1',serif]],devotional:[['.study-topbar h1',serif],['.study-paper','ui']],
 'quick-widget':[['.quick-note-dialog h2',script],['.quick-note-dialog textarea','ui']],settings:[['.settings-app .chrome-title',script],['.settings-card h2',serif],['.settings-card button','ui']],
 reminders:[['.collection-header h1',script]],siena:[['.collection-header h1',script]],trash:[['.chrome-title',script]],
}
try{
 for(const width of process.env.WIDTHS?.split(',').map(Number) ?? [390,768,1100]){
  const context=await b.newContext({viewport:{width,height:920},hasTouch:width<800,reducedMotion:'reduce'})
  await context.route('**/*',route=>new URL(route.request().url()).origin===base?route.continue():route.abort())
  const p=await context.newPage()
  const cdp=await context.newCDPSession(p); await cdp.send('DOM.enable'); await cdp.send('CSS.enable')
  p.setDefaultTimeout(8500)
  await p.clock.setFixedTime(new Date(2026,11,20,12))
  const errors=[], faults=[];p.on('pageerror',error=>errors.push(error.message))
  const go=async(screen,day)=>{
    await p.goto(base+'/tests/field-icon-preview.html?'+new URLSearchParams({fonts:'original',screen,...(day?{day}:{})}))
    await p.locator('html.original-companion').waitFor({state:'attached'})
  }
  const role=async(sel,face)=>{
    const loc=p.locator(sel).first()
    await loc.waitFor({state:'attached'})
    await p.evaluate(()=>document.fonts.ready)
    const {actual,tracking,wordSpacing}=await loc.evaluate(el=>{
      const s=getComputedStyle(el)
      return {actual:s.fontFamily,tracking:s.letterSpacing,wordSpacing:s.wordSpacing}
    })
    if(face===script) {
      assert.ok(['normal','0px'].includes(tracking),sel+': stale tracking '+tracking)
      assert.ok(['normal','0px'].includes(wordSpacing),sel+': stale word spacing '+wordSpacing)
    }
    if(face!=='ui'){
      const {root}=await cdp.send('DOM.getDocument')
      const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:root.nodeId,selector:sel})
      // Input values and composed parents may expose no platform fonts. A
      // positive result must be the exact owner face, never just a CSS name.
      const {fonts}=await cdp.send('CSS.getPlatformFontsForNode',{nodeId})
      if(fonts.length) assert.ok(fonts.some(f=>f.postScriptName===psNames[face]&&f.isCustomFont&&f.glyphCount>0),JSON.stringify({sel,fonts}))
    }

    face==='ui'?assert.doesNotMatch(actual,/TimberInk/,sel):assert.ok(actual.startsWith(face),sel+': '+actual)
  }
  const shot=async name=>{
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+' overflows')
    await p.screenshot({path:out+'/'+width+'-'+name+'.png'})
  }
  {
   for(const doc of referenceFixtures()){
    await go(doc.key==='bfm'?'reference':'reference-mbc')
    await p.evaluate(async doc=>{
      const {setVault}=await import('/src/sync/vault.ts')
      setVault({id:'owner-font-audit',key:'synthetic-key',url:'https://reference-fixture.invalid',anonKey:'synthetic-anon'})
      await (await import('/src/theology/references.ts')).installPrivateReference(doc)
    },doc)
    await p.locator('.reference-card-grid a').first().waitFor()
    await role('.reference-topbar h1',serif)
    await shot(doc.key+'-reference-index')
    await p.locator('.reference-card-grid a').first().click()
    if(doc.key==='mbc' && !await p.locator('.reference-paper').count()){
      await p.locator('.reference-card-grid a').first().click()
    }
    await p.locator('.reference-paper').waitFor()
    await role('.reference-topbar h1',serif)
    await role('.reference-paper','ui')
    await shot(doc.key+'-reference-reader')
    console.log('REFERENCE',doc.key,'index and source reading')
    await p.evaluate(async()=> (await import('/src/sync/vault.ts')).setVault(null))
   }

   for(const [screen,entries] of Object.entries(roles)){
    try {
      await go(screen==='edit-event'?'event':screen)
      if(screen==='edit-event') await p.getByRole('button',{name:'Edit event',exact:true}).first().click()
      for(const [sel,face] of entries) {
        try { await role(sel,face) }
        catch(e) {faults.push(screen+' '+sel+' '+String(e)); console.error(faults.at(-1))}
      }
      await shot(screen)
      console.log('ROLES',width,screen,entries.length)
    } catch(e) {faults.push(screen+' '+String(e)); console.error(faults.at(-1))}

   }
  }
  await go('calendar')
  const calendar=async lens=>{
    const root=p.locator('.field-calendar[data-lens="'+lens+'"]')
    await root.waitFor()
    await role('.field-calendar .month-toggle',script)
    await role('.field-calendar .study-year',script)
    await role('.field-calendar .month-selected h2',script)
    await role(lens==='month'?'.month-cell-head button':lens==='heat'?'.heat-day span':'.field-week-date strong','ui')
    await shot('calendar-'+lens)
    console.log('CALENDAR',width,lens)
  }
  for(const [label,lens] of [['Heatmap','heat'],['Full month','month'],['Week','week']]){
    if(await p.locator('.field-calendar').getAttribute('data-lens')!==lens){
      await p.getByRole('button',{name:'Calendar views',exact:true}).click()
      await p.locator('#dock-calendar-views').getByRole('button',{name:label,exact:true}).click()
    }
    await calendar(lens)
  }
  await p.getByRole('button',{name:'Calendar views',exact:true}).click()
  await p.locator('#dock-calendar-views').getByRole('button',{name:'Day agenda',exact:true}).click()
  await p.locator('.agenda-layout').waitFor()
  await role('.agenda-month-label',serif)
  await role('.agenda-date button strong','ui')
  await shot('timeline')
  await p.locator('.agenda-date button').filter({visible:true}).first().click()
  await role('.day-page-head .agenda-day-heading',script)
  await shot('single-day-agenda')
  await go('day','2027-09-17')
  const editorial=await p.locator('.agenda-layout').evaluate(el=>el.classList.contains('tablet-calendar-portrait')||el.classList.contains('tablet-calendar-landscape'))
  const docked=await p.locator('.agenda-layout').evaluate(el=>el.classList.contains('is-docked'))
  if(!docked) await p.getByRole('button',{name:'Open the month',exact:true}).click()
  await p.locator('.month-panel.is-open').waitFor()
  await role(docked&&!editorial?'.month-panel-name':'.month-panel-head h2',script)
  await role('.month-panel.is-open .study-year',script)
  await role('.month-panel.is-open .heat-day span','ui')
  if(docked&&!editorial){
    await p.getByRole('button',{name:'Next year',exact:true}).click()
    await p.getByRole('group',{name:'Months of 2028'}).getByRole('button',{name:'Feb',exact:true}).click()
    await p.locator('.month-panel-name').getByText('February',{exact:true}).waitFor()
    await role('.month-panel.is-open .study-year',script)
  }
  await shot('day-month-panel')
  console.log('AGENDA',width,docked?'docked month and year traversal':'drawer')
  assert.deepEqual([...errors,...faults],[])
  await context.close()
 }
}finally{await b.close()}
