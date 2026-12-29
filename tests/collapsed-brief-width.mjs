import assert from 'node:assert/strict'
import {execSync} from 'node:child_process'
const {chromium}=await import(execSync('npm root -g').toString().trim()+'/playwright/index.mjs')
const base='http://127.0.0.1:5229'
const browser=await chromium.launch()
for(const [width,height] of [[320,740],[390,844],[440,956],[874,402],[1024,768],[1440,900]]){
const ctx=await browser.newContext({viewport:{width,height},hasTouch:true,isMobile:true})
await ctx.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort())
await ctx.addInitScript(()=>{window.CapacitorCustomPlatform={name:'ios'};window.Capacitor={PluginHeaders:[],nativePromise:async()=>{},nativeCallback:()=>''}})
const p=await ctx.newPage();await p.goto(base+'/tests/field-icon-preview.html?screen=work&fonts=original')
await p.locator('.work-brief').waitFor()
await p.evaluate(async()=>{const {db,changed}=await import('/src/lib/db.ts');const {ST_JOHN_NOTEBOOK}=await import('/src/lib/notebook-desk.ts');const now=Date.now();const all=await db.sienaItems.toArray();await db.sienaItems.bulkDelete(all.filter(x=>x.notebook===ST_JOHN_NOTEBOOK&&x.type!=='reminder').map(x=>x.id));await db.sienaItems.bulkPut([1,3,6,9,12].map((days,i)=>({id:'fixture-'+i,type:'note',title:'Fictional '+i,body:'Long illustrative message '.repeat(42),created:now-days*86400000,updated:now,notebook:ST_JOHN_NOTEBOOK,requiresAction:true})));changed()})
await p.locator('.work-brief-day-toggle').first().waitFor()
const g=()=>p.evaluate(()=>{const q=s=>document.querySelector(s),r=s=>q(s).getBoundingClientRect().width;return {grid:r('.work-grid'),middle:r('.work-middle'),card:r('.work-brief'),shelf:r('.work-resources'),doc:document.documentElement.scrollWidth,viewport:innerWidth,expanded:q('.work-brief-day-toggle[aria-expanded=true]')!==null,align:getComputedStyle(q('.work-grid')).alignItems}})
const collapsed=await g()
await p.locator('.work-brief-day-toggle').first().click();await p.locator('.work-brief-day-toggle').first().getAttribute('aria-expanded')
const expanded=await g();await p.locator('.work-brief-day-toggle').first().click()
const again=await g()
console.log(width,JSON.stringify({collapsed,expanded,again}))
if(!process.env.BASELINE){assert(Math.abs(collapsed.card-expanded.card)<2, 'Collapsed and expanded widths match');assert(Math.abs(again.card-expanded.card)<2,'Closing keeps width');if(width<820){assert(Math.abs(collapsed.card-collapsed.grid)<2,'Phone card fills grid');assert(Math.abs(collapsed.shelf-collapsed.grid)<2,'Work shelf fills grid');}assert(collapsed.doc<=collapsed.viewport+1)}
await ctx.close()
}
await browser.close()
