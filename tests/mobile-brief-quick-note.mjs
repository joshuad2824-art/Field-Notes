import assert from 'node:assert/strict'
import {execSync} from 'node:child_process'
const {chromium}=await import(execSync('npm root -g').toString().trim()+'/playwright/index.mjs')
const base=process.env.BASE||'http://127.0.0.1:5229'
if(!['127.0.0.1','localhost'].includes(new URL(base).hostname))throw Error('Unpaired local fixtures only')
const browser=await chromium.launch()
try{
 for(const [width,height,native] of [[320,740,true],[390,844,true],[440,956,true],[874,402,true],[1024,768,true],[390,844,false],[1440,900,false]]) {
  const context=await browser.newContext({viewport:{width,height},hasTouch:true,isMobile:true})
  await context.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort())
  await context.addInitScript(native=>{
   if(!native)return
   window.CapacitorCustomPlatform={name:'ios'};window.reviewKeyboardEvents={};window.Capacitor={PluginHeaders:[{name:'Keyboard',methods:[{name:'setAccessoryBarVisible',rtype:'promise'},{name:'hide',rtype:'promise'},{name:'addListener',rtype:'callback'},{name:'removeListener',rtype:'promise'}]}],nativePromise:async()=>{},nativeCallback:(_p,_m,o,cb)=>{window.reviewKeyboardEvents[o.eventName]=cb;return 'test'}}
  },native)
  const p=await context.newPage();p.setDefaultTimeout(15000)
  await p.goto(base+'/tests/field-icon-preview.html?screen=work');await p.locator('.work-brief').waitFor()
  await p.evaluate(async()=>{
   const {db,changed}=await import('/src/lib/db.ts');const {ST_JOHN_NOTEBOOK}=await import('/src/lib/notebook-desk.ts');const now=Date.now()
   const body='A long reference https://example.test/'+'a'.repeat(420)+'\n\n| Name | Long value | Result |\n|---|---|---|\n| '+ 'W'.repeat(250)+' | '+ 'Q'.repeat(220)+' | Complete |\n\n```text\n'+ 'X'.repeat(600)+'\n```\n\n'+'- [ ] A long nested line '.repeat(20)
   const all=await db.sienaItems.toArray()
   await db.sienaItems.bulkDelete(all.filter(x=>x.notebook===ST_JOHN_NOTEBOOK&&x.type!=='reminder').map(x=>x.id))
   const item=(id,offset)=>({id,type:'note',title:id,body,created:now-offset*86400000,updated:now,notebook:ST_JOHN_NOTEBOOK,requiresAction:true})
   await db.sienaItems.bulkPut([item('Fixture today one',0),item('Fixture today two',0),item('Fixture yesterday',1),item('Fixture older',5)])
   changed()
  })
  await p.getByRole('heading',{name:'Fixture today one',exact:true}).waitFor()
  const geometry=()=>p.evaluate(()=>{const sc=document.querySelector('.notebook-desk'),grid=document.querySelector('.work-grid'),card=document.querySelector('.work-brief');return{doc:[document.documentElement.scrollWidth,innerWidth],sc:[sc.scrollWidth,sc.clientWidth],grid:[grid.scrollWidth,grid.clientWidth],card:[card.scrollWidth,card.clientWidth]}})
  const before=await geometry();console.log(width,'dashboard',JSON.stringify(before))
  if(!process.env.BASELINE){
   assert(before.doc[0]<=before.doc[1]+1&&before.sc[0]<=before.sc[1]+1,'Dashboard cannot scroll sideways')
   assert.equal(await p.getByRole('heading',{name:'Fixture yesterday',exact:true}).count(),0,'Older day content collapsed')
   assert.equal(await p.getByRole('heading',{name:'Fixture today two',exact:true}).count(),1)
   await p.getByRole('button',{name:/Yesterday/}).click()
   await p.getByRole('heading',{name:'Fixture yesterday',exact:true}).waitFor()
   assert.equal(await p.getByRole('heading',{name:'Fixture today one',exact:true}).count(),0,'One day at a time')
   assert((await geometry()).sc[0]<=(await geometry()).sc[1]+1)
  }
  await p.goto(base+'/quick-note');const editor=p.getByRole('textbox',{name:'Quick note',exact:true});await editor.waitFor()
  const long=Array.from({length:80},(_,i)=>'Fictional line '+i+' '+('pasted words '.repeat(8))).join('\n')
  await editor.fill(long)
  const kb=width>height&&width<1000?174:330
  if(native) await p.evaluate(h=>window.dispatchEvent(Object.assign(new Event('fieldNotesKeyboardFrame'),{keyboardHeight:h})),kb)
  else await p.evaluate(h=>{Object.defineProperty(window.visualViewport,'height',{configurable:true,value:innerHeight-h});window.visualViewport.dispatchEvent(new Event('resize'))},kb)
  await p.waitForFunction(()=>document.querySelector('.keyboard-open'))
  await editor.press('Control+End')
  const note=await editor.evaluate(e=>{const r=e.getBoundingClientRect(),root=document.getElementById('root').getBoundingClientRect(),scrim=e.closest('.scrim').getBoundingClientRect();return{editor:[r.top,r.bottom,r.height,e.scrollTop,e.scrollHeight,e.clientHeight],root:[root.top,root.bottom],scrim:[scrim.top,scrim.bottom],length:e.value.length}})
  console.log(width,'keyboard',JSON.stringify(note))
  if(!process.env.BASELINE){
   assert(note.editor[1]<=note.root[1]+1,'Editor bottom stays above keyboard')
   assert(note.editor[2]>25,'Editor remains usable')
   assert(note.editor[4]>note.editor[5],'Long text overflows into an inner scroller')
   await editor.evaluate(e=>{e.scrollTop=e.scrollHeight})
   assert(await editor.evaluate(e=>e.scrollTop>0),'Long note can reach its end')
   assert.equal(await editor.inputValue(),long,'All pasted text retained')
   const destination=p.locator('.quick-note-destination')
   assert(await destination.isVisible(),'Notebook picker remains accessible')
   await p.getByRole('button',{name:'Done',exact:true}).click()
   await editor.waitFor({state:'detached'})
   assert.equal(await p.evaluate(async text=>{const {db}=await import('/src/lib/db.ts');return (await db.pages.toArray()).filter(x=>x.body===text).length},long),1,'Long note files exactly once')
  }
  await context.close()
 }
}finally{await browser.close()}
