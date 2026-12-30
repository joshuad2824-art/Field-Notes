import assert from 'node:assert/strict'
import { execSync } from 'node:child_process'
import { mkdirSync,writeFileSync } from 'node:fs'
const {chromium}=await import(execSync('npm root -g').toString().trim()+'/playwright/index.mjs')
const base=process.env.BASE||'http://127.0.0.1:5407'
if(!['127.0.0.1','localhost'].includes(new URL(base).hostname)) throw Error('Fictional unpaired localhost only')
const out=process.env.IPAD_AGENDA_OUT||'/tmp/field-notes-web-agenda'
mkdirSync(out,{recursive:true})
const browser=await chromium.launch()
const cases=[[744,1133],[834,1194],[1032,1376],[800,600],[1133,744],[1194,834],[1376,1032],[640,900],[390,844]]
const selectedWidths=(process.env.IPAD_AGENDA_WIDTHS||'').split(',').filter(Boolean).map(Number)
const report=[]
try {
 for(const [width,height] of cases.filter(([w])=>!selectedWidths.length||selectedWidths.includes(w))){
 const ctx=await browser.newContext({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'})
 await ctx.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort())
 const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(12000)
 await p.clock.setFixedTime(new Date(2026,11,29,12))
 const portrait=width<height&&width>=700,tablet=width>=700
 const shot=async name=>{await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:out+'/'+width+'-'+name+'.png'})}
 try {
  await p.goto(base+'/tests/field-icon-preview.html?fonts=original&screen=day');await p.locator('.agenda-layout').waitFor()
  await p.evaluate(async()=>{
   if(localStorage.getItem('field-notes.vault'))throw Error('Unpaired fixture only')
   const {db,changed}=await import('/src/lib/db.ts')
   const created=Date.now()
   await db.events.bulkPut(Array.from({length:9},(_,i)=>({
    id:'editorial-test-'+i,title:i%3===0?'Fictional family gathering and an especially long event title that needs room to wrap without hiding the time '+i:
    'Fictional editorial event '+i,date:i===8?'2026-12-30':'2026-12-29',startTime:i<2?undefined:'10:15',endTime:i<2?undefined:'11:45',location:i%2===0?'A fictional location with a descriptive address and long names':undefined,created,updated:created
   })))
   changed()
  })
  await p.locator('[data-day="2026-12-29"] .event-row-title').filter({hasText:'Fictional editorial event 7'}).waitFor()
  await p.evaluate(()=>document.fonts.ready)
  const read=()=>p.evaluate(async()=>{const {db}=await import('/src/lib/db.ts');return db.events.toArray()})
  const before=await read()
  if(tablet){
   assert.equal(await p.locator('.agenda-layout').evaluate((e,cls)=>e.classList.contains(cls),portrait?'tablet-calendar-portrait':'tablet-calendar-landscape'),true)
   assert.equal(await p.locator('.month-panel-views').count(),0)
   assert.equal(await p.locator('.month-panel-chips').count(),0)
   assert.equal(await p.locator('.month-panel-steps').count(),0)
   const box=async s=>p.locator(s).boundingBox()
   const a=await box('.agenda-days'),m=await box('.month-panel'),d=await box('.agenda-sheet')
   assert.ok(Math.abs(a.width-width/2)<width*.09,'Two-pane split stays near half the viewport')
   if(portrait){assert(m&&Math.abs(m.width-width*.52)<3);assert.equal(d,null)}
   else {assert(d&&Math.abs(d.width-width/2)<width*.04);assert(m&&m.x<0)}
   const rows=await p.locator('[data-day="2026-12-29"] .event-row').evaluateAll(els=>els.map(el=>{
    const r=el.getBoundingClientRect(),t=el.querySelector('.event-row-time').getBoundingClientRect(),title=el.querySelector('.event-row-title').getBoundingClientRect()
    return {top:r.top,bottom:r.bottom,left:r.left,right:r.right,width:r.width,height:r.height,timeTop:t.top,timeBottom:t.bottom,titleBottom:title.bottom,scrollWidth:el.scrollWidth,clientWidth:el.clientWidth,clamp:getComputedStyle(el.querySelector('.event-row-title')).webkitLineClamp}
   }))
   assert(rows.length>=11,'Synthetic busy day has all events')
   for(let i=0;i<rows.length;i++){
    const r=rows[i]
    assert(r.height>=44,'Event touch target')
    assert.equal(r.clamp,'2','Timeline titles are limited to two lines')
    assert(r.timeTop>=r.titleBottom-1 && r.timeBottom<=r.bottom+1,'Time stays below title and inside its own row')
    assert(r.scrollWidth<=r.clientWidth+2,'No horizontal clipping')
    if(i)assert(r.top>=rows[i-1].bottom-1,'Event rows do not overlap')
   }
   const quiet=await p.locator('[data-day="2027-01-02"]').boundingBox()
   if(quiet)assert(quiet.height<110,'Empty days stay compact')
   assert.equal(await p.locator('.agenda-days .event-row-place').first().isVisible(),false,'Timeline is title and time summary')
   await shot('agenda')
   if(portrait){
    await p.locator('[data-day="2026-12-29"] .agenda-date button').click()
    await p.locator('.agenda-sheet.is-open').waitFor()
    await p.locator('.agenda-sheet .event-row-place').filter({hasText:'A fictional location'}).first().waitFor()
    await shot('portrait-detail')
    await p.getByRole('button',{name:'Close day detail',exact:true}).click()
    assert.equal(await p.locator('.agenda-sheet').isVisible(),false)
   }else{
    await p.locator('.agenda-sheet .event-row-place').filter({hasText:'A fictional location'}).first().waitFor()
    const independent=await p.evaluate(()=>{
     const rail=document.querySelector('.agenda-days'),sheet=document.querySelector('.agenda-sheet')
     const railBefore=rail.scrollTop,sheetBefore=sheet.scrollTop
     sheet.scrollTop=sheetBefore+180
     const sheetAfter=sheet.scrollTop,railAfter=rail.scrollTop
     rail.scrollTop=railBefore+80
     const result={railBefore,railAfter,sheetBefore,sheetAfter,sheetAfterRail:sheet.scrollTop}
     rail.scrollTop=railBefore;sheet.scrollTop=sheetBefore
     return result
    })
    assert(independent.sheetAfter>independent.sheetBefore,'Busy selected-day detail is independently scrollable')
    assert.equal(independent.railAfter,independent.railBefore,'Detail scroll does not shift agenda')
    assert.equal(independent.sheetAfterRail,independent.sheetAfter,'Agenda scroll does not shift detail')
    await p.locator('[data-day="2026-12-30"] .agenda-date button').click()
    await p.locator('.agenda-sheet .day-page-head p').filter({hasText:'December 30'}).waitFor()
    await p.locator('[data-day="2026-12-29"] .agenda-date button').click()
    await p.locator('.agenda-sheet .day-page-head p').filter({hasText:'December 29'}).waitFor()
    await p.locator('.agenda-days').evaluate(el=>{
     const point=x=>new Touch({identifier:1,target:el,clientX:x,clientY:220})
     el.dispatchEvent(new TouchEvent('touchstart',{touches:[point(90)],bubbles:true}))
     el.dispatchEvent(new TouchEvent('touchend',{changedTouches:[point(210)],bubbles:true}))
    })
    await p.locator('.month-panel.is-open').waitFor()
   }
   const grid=p.locator('.month-panel .heat-grid')
   await grid.evaluate(el=>{
    const point=y=>new Touch({identifier:2,target:el,clientX:120,clientY:y})
    el.dispatchEvent(new TouchEvent('touchstart',{touches:[point(250)],bubbles:true}))
    el.dispatchEvent(new TouchEvent('touchend',{changedTouches:[point(110)],bubbles:true}))
   })
   await p.waitForFunction(()=>document.querySelector('.month-panel-head h2')?.textContent.includes('January 2027'))
   await p.locator('.month-panel .heat-day[aria-label^="2027-01-05"]').click()
   await p.locator('[data-day="2027-01-05"]').waitFor()
   await p.waitForFunction(()=>{
    const day=document.querySelector('[data-day="2027-01-05"]')?.getBoundingClientRect()
    const rail=document.querySelector('.agenda-days')?.getBoundingClientRect()
    return day&&rail&&Math.abs(day.top-rail.top)<60
   })
   if(!portrait)await p.locator('.month-panel.is-open').waitFor({state:'detached'})
   else assert.equal(await p.locator('.month-panel .heat-day[aria-label^="2027-01-05"]').getAttribute('aria-pressed'),'true')
   if(!portrait)await p.getByRole('button',{name:'Open the month',exact:true}).click()
   await p.getByRole('button',{name:'Go to today',exact:true}).click()
  }else{
   assert.equal(await p.locator('.tablet-calendar-portrait,.tablet-calendar-landscape').count(),0)
   await p.getByRole('button',{name:'Open the month',exact:true}).click()
   await p.locator('.month-panel.is-open').waitFor()
   await shot('phone-drawer')
   await p.keyboard.press('Escape')
  }
  const dock=p.getByRole('navigation',{name:'Primary navigation'})
  const dockBox=await dock.boundingBox()
  assert(dockBox&&dockBox.y+dockBox.height<=height,'Floating dock stays on screen')
  const choose=async(label,lens)=>{
   await dock.getByRole('button',{name:'Calendar views',exact:true}).click()
   await p.locator('#dock-calendar-views').getByRole('button',{name:label,exact:true}).click()
   await p.locator('.field-calendar[data-lens="'+lens+'"]').waitFor()
  }
  await choose('Heatmap','heat')
  await p.locator('.field-calendar .heat-grid').evaluate(el=>{
   const point=y=>new Touch({identifier:3,target:el,clientX:110,clientY:y})
   el.dispatchEvent(new TouchEvent('touchstart',{touches:[point(250)],bubbles:true}))
   el.dispatchEvent(new TouchEvent('touchend',{changedTouches:[point(110)],bubbles:true}))
  })
  await p.waitForURL('**/calendar/2027-01')
  await p.locator('.field-calendar .heat-grid').evaluate(el=>{
   const point=y=>new Touch({identifier:4,target:el,clientX:110,clientY:y})
   el.dispatchEvent(new TouchEvent('touchstart',{touches:[point(110)],bubbles:true}))
   el.dispatchEvent(new TouchEvent('touchend',{changedTouches:[point(250)],bubbles:true}))
  })
  await p.waitForURL('**/calendar/2026-12')
  await p.locator('.field-calendar .heat-day[aria-label^="2026-12-29"]').click()
  const font=s=>p.locator(s).first().evaluate(e=>getComputedStyle(e).fontFamily)
  assert.match(await font('.month-toggle .study-year'),/^TimberInkScript/)
  assert.match(await font('.field-calendar .heat-day span'),/^Archivo,/)
  assert.match(await font('.month-selected .event-row-time'),/^Archivo/)
  const cdp=await ctx.newCDPSession(p);await cdp.send('DOM.enable');await cdp.send('CSS.enable')
  const {root}=await cdp.send('DOM.getDocument'),{nodeId}=await cdp.send('DOM.querySelector',{nodeId:root.nodeId,selector:'.month-toggle .study-year'})
  const {fonts}=await cdp.send('CSS.getPlatformFontsForNode',{nodeId})
  assert(fonts.some(f=>f.postScriptName==='TimberInkScript2-Italic'&&f.glyphCount>0),'Exact owner numeral face renders')
  await p.evaluate(()=>{
   const sample=document.createElement('span');sample.id='numeral-font-specimen';sample.textContent='NOTE 2027'
   sample.style.cssText='font: 400 32px var(--study-serif);position:fixed;left:0;top:0;opacity:.1'
   document.body.append(sample)
  })
  await p.evaluate(()=>document.fonts.ready)
  const {root:sampleRoot}=await cdp.send('DOM.getDocument'),{nodeId:specimenId}=await cdp.send('DOM.querySelector',{nodeId:sampleRoot.nodeId,selector:'#numeral-font-specimen'})
  const {fonts:specimenFonts}=await cdp.send('CSS.getPlatformFontsForNode',{nodeId:specimenId})
  assert(specimenFonts.some(f=>f.postScriptName==='TimberInkSerif-Regular'&&f.glyphCount>0),'Exact original serif letters stay serif')
  assert(specimenFonts.some(f=>f.postScriptName==='TimberInkScript2-Italic'&&f.glyphCount>0),'Mixed serif role uses exact script for numerals only')
  await p.locator('#numeral-font-specimen').evaluate(e=>e.remove())
  await shot('heatmap')
  await choose('Full month','month')
  if(tablet){
   const cells=await p.locator('.month-event').evaluateAll(els=>els.map(el=>{
    const r=el.getBoundingClientRect(),t=el.querySelector('small').getBoundingClientRect()
    const title=el.querySelector('strong')
    return {height:r.height,timeTop:t.top,timeBottom:t.bottom,rowBottom:r.bottom,titleBottom:title.getBoundingClientRect().bottom,
      fullTitle:title.textContent,clamp:getComputedStyle(title).webkitLineClamp}
   }))
   assert(cells.some(c=>c.fullTitle.includes('especially long event title')))
   for(const c of cells)assert(c.height<=65&&c.timeTop>=c.titleBottom-1&&c.timeBottom<=c.rowBottom+1&&c.clamp==='2','Compact month-cell preview keeps time visible')
  }
  await shot('full-month')
  await choose('Week','week');await shot('week')
  assert.deepEqual(await read(),before,'Calendar presentations must not change event data')
  if(tablet){
   await p.evaluate(async()=>{
    const {db,changed}=await import('/src/lib/db.ts')
    await db.events.bulkDelete(Array.from({length:9},(_,i)=>'editorial-test-'+i));changed()
   })
   await dock.getByRole('button',{name:'Calendar views',exact:true}).click()
   await p.locator('#dock-calendar-views').getByRole('button',{name:'Day agenda',exact:true}).click()
   await p.locator('.agenda-layout').waitFor()
   await p.locator('[data-day="2026-12-29"] .event-row-title').first().waitFor()
   const completeDays=await p.evaluate(()=>{
    const rail=document.querySelector('.agenda-days'),bounds=rail.getBoundingClientRect()
    const dock=document.querySelector('.floating-nav').getBoundingClientRect()
    return [...rail.querySelectorAll('.agenda-day')].filter(el=>{
      const r=el.getBoundingClientRect();return r.top>=bounds.top-1&&r.bottom<=Math.min(bounds.bottom,dock.top)+1
    }).length
   })
   assert(completeDays>2,'Moderate schedule permits at least three complete days before the dock')
   await shot('moderate-agenda')
  }
  assert.deepEqual(errors,[]);console.log('PASS',width,height);report.push({width,height,status:'pass'})
 }catch(e){await shot('failed').catch(()=>{});console.log('FAIL',width,height,e.stack);report.push({width,height,status:'fail',error:String(e)})}
 await ctx.close()
 }
}finally{await browser.close();writeFileSync(out+'/report.json',JSON.stringify(report,null,2));if(report.some(r=>r.status!=='pass'))process.exitCode=1}
