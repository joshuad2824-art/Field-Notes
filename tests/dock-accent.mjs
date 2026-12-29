import assert from 'node:assert/strict'
import {execSync} from 'node:child_process'
const {chromium}=await import(execSync('npm root -g').toString().trim()+'/playwright/index.mjs')
const base=process.env.BASE||'http://127.0.0.1:5229'
if (!['127.0.0.1','localhost'].includes(new URL(base).hostname))throw Error('Local fixture only')
const browser=await chromium.launch()
try{
const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
await ctx.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort())
await ctx.addInitScript(()=>{window.CapacitorCustomPlatform={name:'ios'};window.Capacitor={PluginHeaders:[],nativePromise:async()=>{},nativeCallback:()=>''}})
const p=await ctx.newPage()
await p.goto(base+'/tests/field-icon-preview.html?screen=work')
await p.locator('.dock-navigation').waitFor()
const rows=await p.evaluate(async()=>{
 const {setSettings}=await import('/src/lib/settings.ts')
 const {COVER_COLORS}=await import('/src/lib/model.ts')
 const {dockAccent}=await import('/src/lib/theme.ts')
 const rgb=h=>'rgb('+[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)).join(', ')+')'
 const rows=[]
 for(const color of COVER_COLORS){
  setSettings({calendarColor:color})
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
  const nav=document.querySelector('.dock-navigation'), active=nav.querySelector('[aria-current=page]'), inactive=nav.querySelector('.dock-rooms a:not([aria-current])'), add=nav.querySelector('.pill-add')
  if(!active||!inactive||!add)throw Error('Missing dock controls')
  rows.push({color,expected:rgb(dockAccent(color)),active: getComputedStyle(active).backgroundColor, activeInk:getComputedStyle(active).color, inactive:getComputedStyle(inactive).color, add:getComputedStyle(add).color, addBg:getComputedStyle(add).backgroundColor, plusWeight:getComputedStyle(add.querySelector('svg')).strokeWidth})
 }
 return rows
})
for(const row of rows){assert.equal(row.active,row.expected,JSON.stringify(row));assert.equal(row.inactive,row.expected);assert.equal(row.add,row.expected);assert.equal(row.activeInk,'rgb(17, 17, 17)');assert.equal(row.addBg,'rgb(17, 17, 17)');assert.equal(row.plusWeight,'2.6px')}
console.log(rows.length,'theme colors passed; active and inactive swap; bold dark Add')
await p.screenshot({path:'/tmp/field-notes-dock-accent.png'})
await ctx.close()
}finally{await browser.close()}
