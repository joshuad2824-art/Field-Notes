import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync,readdirSync } from 'node:fs'
import { execSync } from 'node:child_process'
const base=process.env.BASE||'http://127.0.0.1:5519'
assert.ok(['127.0.0.1','localhost'].includes(new URL(base).hostname),'Built localhost, fictional only')
const expected=[
  ['TimberInkScript2-Italic','TimberInkScript2-Italic.ttf'],
  ['TimberInkSerif-Regular','TimberInkSerif-Regular.ttf']
]
const sha=path=>createHash('sha256').update(readFileSync(path)).digest('hex')
for(const [prefix,file] of expected){
  const name=readdirSync('dist/assets').find(n=>n.startsWith(prefix+'-')&&n.endsWith('.ttf'))
  assert.ok(name, 'Compiled font is packaged')
  assert.equal(sha('dist/assets/'+name),sha('src/assets/field-display/'+file))
}
assert.match(readFileSync('dist/sw.js','utf8'),/VERSION = 'v63'/)
const {chromium}=await import(execSync('npm root -g').toString().trim()+'/playwright/index.mjs')
const b=await chromium.launch()
try{
 for(const [width,height,touch] of [[390,844,true],[820,1180,true],[1180,820,true],[1440,900,false]]){
  const c=await b.newContext({viewport:{width,height},hasTouch:touch,serviceWorkers:'block',reducedMotion:'reduce'})
  await c.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort())
  const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(12000)
  await p.goto(base+'/')
  await p.locator('.board-month h2 .study-year').waitFor()
  assert.equal(await p.evaluate(()=>localStorage.getItem('field-notes.vault')),null)
  await p.evaluate(()=>document.fonts.ready)
  const cdp=await c.newCDPSession(p);await cdp.send('DOM.enable');await cdp.send('CSS.enable')
  const {root}=await cdp.send('DOM.getDocument')
  const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:root.nodeId,selector:'.board-month h2 .study-year'})
  const {fonts}=await cdp.send('CSS.getPlatformFontsForNode',{nodeId})
  assert(fonts.some(f=>f.postScriptName==='TimberInkScript2-Italic'&&f.glyphCount>0),'Script numerals render in compiled app')
  await p.goto(base+'/quick-note')
  const editor=p.getByRole('textbox',{name:'Quick note',exact:true});await editor.waitFor()
  const note='Fictional compiled release note '+width+'\nSaved without a paired archive.'
  await editor.fill(note)
  await p.getByRole('button',{name:'Done',exact:true}).click()
  await editor.waitFor({state:'detached'})
  const persisted=()=>p.evaluate(text=>new Promise((resolve,reject)=>{
    const req=indexedDB.open('field-notes')
    req.onerror=()=>reject(req.error);req.onsuccess=()=>{
      const db=req.result;const records=db.transaction('pages','readonly').objectStore('pages').getAll()
      records.onsuccess=()=>{resolve(records.result.filter(row=>row.body===text).length);db.close()}
      records.onerror=()=>{reject(records.error);db.close()}
    }
  }),note)
  assert.equal(await persisted(),1,'Synthetic note filed exactly once')
  await p.reload();await p.locator('.redesign-application').waitFor()
  assert.equal(await persisted(),1,'Synthetic note persists through reload')
  await p.goto(base+'/settings')
  assert.equal(await p.getByRole('switch',{name:'Work placeholders'}).getAttribute('aria-checked'),'false')
  assert.deepEqual(errors,[])
  console.log('PASS compiled',width,height,'owner fonts, unpaired Quick Note save/reload, default placeholder toggle')
  await c.close()
 }
}finally{await b.close()}
