import assert from 'node:assert/strict'
import {execSync} from 'node:child_process'
const {chromium}=await import(execSync('npm root -g').toString().trim()+'/playwright/index.mjs')
const base=process.env.BASE||'http://127.0.0.1:5229'
if(!['127.0.0.1','localhost'].includes(new URL(base).hostname))throw Error('Local fixtures only')
const browser=await chromium.launch()
try{
for(const width of [320,390,440]){
const ctx=await browser.newContext({viewport:{width,height:844},isMobile:true,hasTouch:true})
await ctx.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort())
await ctx.addInitScript(()=>{window.CapacitorCustomPlatform={name:'ios'};window.Capacitor={PluginHeaders:[],nativePromise:async()=>{},nativeCallback:()=>''}})
const p=await ctx.newPage();await p.goto(base+'/tests/field-icon-preview.html?screen=work')
await p.locator('.floating-nav').waitFor()
await p.evaluate(async()=>{const {db,changed}=await import('/src/lib/db.ts'),{ST_JOHN_NOTEBOOK}=await import('/src/lib/notebook-desk.ts');const now=Date.now();await db.sienaItems.bulkPut([{id:'fake-long',type:'note',title:'Fictional long brief',body:'Example sentence. '.repeat(420),created:now,updated:now,notebook:ST_JOHN_NOTEBOOK,requiresAction:true}]);changed()})
await p.getByRole('heading',{name:'Fictional long brief'}).waitFor()
const states=await p.evaluate(async()=>{const el=document.querySelector('.notebook-desk'),nav=document.querySelector('.floating-nav');const results=[];const frame=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));for(const top of [0,100,300,700,1200,600,200,0]){el.scrollTop=top;await frame();const box=nav.getBoundingClientRect();results.push({scroll:el.scrollTop,hidden:nav.classList.contains('receded'),bottom:box.bottom,visible:box.height>0&&box.bottom<=innerHeight+1})}return results})
assert(states.some(x=>x.scroll>600));assert(states.every(x=>!x.hidden&&x.visible));assert(states.every(x=>Math.abs(x.bottom-states[0].bottom)<2))
console.log(width,'PASS dock remains in place scrolling down/up')
await ctx.close()
}
}finally{await browser.close()}
