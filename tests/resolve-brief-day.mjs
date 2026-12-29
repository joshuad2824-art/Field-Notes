import assert from 'node:assert/strict'
import {execSync} from 'node:child_process'
const {chromium}=await import(execSync('npm root -g').toString().trim()+'/playwright/index.mjs')
const base=process.env.BASE||'http://127.0.0.1:5229'
if(!['127.0.0.1','localhost'].includes(new URL(base).hostname))throw Error('Unpaired local fixtures only')
const browser=await chromium.launch()
try{
const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
await context.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort())
const page=await context.newPage()
await page.goto(base+'/tests/field-icon-preview.html?screen=work')
await page.locator('.work-brief').waitFor()
await page.evaluate(async()=>{
const {db,changed}=await import('/src/lib/db.ts'),{ST_JOHN_NOTEBOOK}=await import('/src/lib/notebook-desk.ts')
const now=Date.now(),all=await db.sienaItems.toArray()
await db.sienaItems.bulkDelete(all.filter(x=>x.notebook===ST_JOHN_NOTEBOOK&&x.type!=='reminder').map(x=>x.id))
const note=(id,offset)=>({id,type:'note',title:id,body:'Fictional test',created:now-offset*86400000,updated:now,notebook:ST_JOHN_NOTEBOOK,requiresAction:true})
await db.sienaItems.bulkPut([note('Reviewed one',5),note('Reviewed two',5),note('Other day',8),{...note('Reference only',5),requiresAction:false},{...note('Reminder on day',5),type:'reminder',dueAt:now}])
changed()
})
const first=page.locator('.work-brief-day-toggle').first()
await first.waitFor()
await first.click()
const action=page.getByRole('button',{name:'Resolve day',exact:true});await action.waitFor()
await action.click();await page.getByText('Resolve 2 messages from this day?').waitFor();await page.getByRole('button',{name:'Cancel',exact:true}).click()
assert.equal(await page.evaluate(async()=>{const {db}=await import('/src/lib/db.ts');return (await db.sienaItems.get('Reviewed one')).resolvedAt}),undefined)
await action.click()
await page.getByText('Resolve 2 messages from this day?').waitFor()
await page.locator('.work-brief-day-actions').getByRole('button',{name:'Resolve',exact:true}).click()
await page.getByText('Resolve 2 messages from this day?').waitFor({state:'detached'})
await page.waitForFunction(async()=>{const {db}=await import('/src/lib/db.ts');return Boolean((await db.sienaItems.get('Reviewed one')).resolvedAt)})
const results=await page.evaluate(async()=>{
const {db}=await import('/src/lib/db.ts'),{isSienaArchived}=await import('/src/lib/siena-archive.ts')
const ids=['Reviewed one','Reviewed two','Other day','Reference only','Reminder on day']
return Promise.all(ids.map(async id=>{const x=await db.sienaItems.get(id);return {id,resolved:!!x.resolvedAt,archived:isSienaArchived(x),completed:!!x.completedAt}}))
})
assert.deepEqual(results.map(x=>x.resolved),[true,true,false,false,false])
assert.deepEqual(results.map(x=>x.archived),[true,true,false,true,false])
assert.equal(results[4].completed,false)
const race=await page.evaluate(async()=>{
const {db}=await import('/src/lib/db.ts'),{resolveSienaDay}=await import('/src/lib/siena-items.ts'),{isoDay}=await import('/src/lib/format.ts')
const x=await db.sienaItems.get('Other day')
try{await resolveSienaDay(x.notebook,isoDay(x.created),[{id:x.id,updated:x.updated-1}]);return false}catch{return !(await db.sienaItems.get(x.id)).resolvedAt}
})
assert(race,'Changed row rejects whole day')
console.log('PASS: confirmed exact group, cancel, retained original rows and Archive, other day and reminders untouched, stale version rejected.')
}finally{await browser.close()}
