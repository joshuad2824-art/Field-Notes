import assert from 'node:assert/strict'
import {WORK_SOURCE_CALENDAR} from '../src/work-calendar/wire.ts'
import {execSync} from 'node:child_process'
const {chromium}=await import(`${execSync('npm root -g',{encoding:'utf8'}).trim()}/playwright/index.mjs`)
const BASE=process.env.BASE||'http://127.0.0.1:5198'
if(!['localhost','127.0.0.1'].includes(new URL(BASE).hostname))throw Error('Local fictional fixtures only')
const b=await chromium.launch()
try {
 for(const viewport of [{width:390,height:844},{width:820,height:1180},{width:1180,height:820}]) {
 const c=await b.newContext({viewport,timezoneId:'America/Chicago'})
 const stamp='2026-12-30T12:00:00-06:00', day='2026-12-30'
 const make=(id,title,placeholder)=>({id,title,date:day,startTime:'09:00',endTime:'10:00',allDay:false,...(placeholder===undefined?{}:{placeholder})})
 const entries=[make('required','Fictional required planning session',false),make('optional','Fictional optional placeholder session',true),make('legacy','Fictional unclassified calendar entry',undefined)]
 let fetches=0
 await c.route('**/*',async r=>{
  const u=new URL(r.request().url());if(u.origin===new URL(BASE).origin)return r.continue()
  if(u.hostname==='work-fixture.invalid'&&u.pathname==='/rest/v1/work_calendar_snapshots'){
   fetches++;return r.fulfill({json:[{source_calendar:WORK_SOURCE_CALENDAR,fetched_at:new Date(stamp).toISOString(),from_date:'2026-12-01',to_date:'2027-03-01',timezone:'America/Chicago',events:entries}]})
  }
  return r.abort()
 })
 const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(10000)
 await p.clock.install({time:new Date(stamp)})
 await p.goto(BASE+'/tests/redesign-check.html');await p.getByRole('button',{name:'Load redesign fixtures'}).click();await p.getByText('Fixtures ready').waitFor()
 await p.evaluate(()=>{localStorage.setItem('field-notes.vault',JSON.stringify({url:'https://work-fixture.invalid',anonKey:'fictional-key',key:'fictional-vault',id:'fictional-vault'}))})
 const check=async(route,show)=>{
  await p.goto(BASE+route);await p.getByText('Fictional required planning session',{exact:true}).first().waitFor()
  assert.ok(await p.getByText('Fictional unclassified calendar entry',{exact:true}).count()>0,`${route}: legacy present`)
  assert.equal((await p.getByText('Fictional optional placeholder session',{exact:true}).count())>0,show,`${route}: placeholder visibility`)
 }
 const routes=['/','/calendar','/day/'+day]
 for(const route of routes)await check(route,false)
 await p.goto(BASE+'/settings');const toggle=p.getByRole('switch',{name:'Work placeholders'});assert.equal(await toggle.getAttribute('aria-checked'),'false');await toggle.click();assert.equal(await toggle.getAttribute('aria-checked'),'true')
 for(const route of routes)await check(route,true)
 await p.reload();await p.getByText('Fictional optional placeholder session',{exact:true}).first().waitFor()
 await p.goto(BASE+'/settings');assert.equal(await toggle.getAttribute('aria-checked'),'true');await toggle.click()
 for(const route of routes)await check(route,false)
 assert.ok(fetches>0);assert.deepEqual(errors,[]);console.log('PASS',viewport.width,viewport.height,'default excluded, settings restore, persisted across reload, all three views')
 await c.close()
 }
} finally {await b.close()}
