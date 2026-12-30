import assert from 'node:assert/strict'
import {execSync} from 'node:child_process'
const {chromium}=await import(execSync('npm root -g').toString().trim()+'/playwright/index.mjs')
const base=process.env.BASE||'http://127.0.0.1:5399'
if(!['localhost','127.0.0.1'].includes(new URL(base).hostname))throw Error('Local fictional unpaired fixtures only')
const b=await chromium.launch()
try {
for(const [width,height] of [[744,1133],[1133,744],[640,900],[390,844]]) {
  const c=await b.newContext({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'})
  await c.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort())
  const p=await c.newPage();await p.clock.setFixedTime(new Date(2026,11,20,12))
  await p.goto(base+'/tests/field-icon-preview.html?fonts=original&screen=today')
  await p.locator('.redesign-application').waitFor();await p.evaluate(()=>document.fonts.ready)
  const result=await p.evaluate(()=>{
    const screen=document.querySelector('.board-screen'),content=document.querySelector('.approved-content')
    const dock=document.querySelector('.floating-nav.dock-navigation'),shelf=document.querySelector('.board-shelf')
    const before=dock.getBoundingClientRect(),shelfY=shelf.getBoundingClientRect().top
    const color=getComputedStyle(shelf).backgroundColor
    const shelfDisplay=getComputedStyle(shelf).display
    screen.scrollTop=screen.scrollHeight
    const after=dock.getBoundingClientRect()
    return {contentBottom:content.getBoundingClientRect().bottom,screenBottom:screen.getBoundingClientRect().bottom,
      dockY:before.top,afterY:after.top,dockBottom:after.bottom,shelfMoved:shelfY-shelf.getBoundingClientRect().top,
      scrollTop:screen.scrollTop,color,shelfDisplay,finalBottom:document.querySelector('.board-theology').getBoundingClientRect().bottom}
  })
  assert.equal(result.dockY,result.afterY,'Dock remains fixed as page scrolls')
  if(width>=600) {
    assert.ok(result.contentBottom>=height-1 && result.screenBottom>=height-1,'No reserved outside dock band')
    assert.ok(result.shelfMoved>0 && result.scrollTop>0,'Page scrolls behind dock')
    assert.equal(result.color,'rgba(0, 0, 0, 0)','No colored shelf card')
    assert.ok(result.finalBottom<=result.dockY+1,'Last content can move fully above dock')
  } else {
    assert.equal(result.shelfDisplay,'none','Phone shelf remains hidden')
  }
  assert.ok(result.dockBottom<=height,'Dock remains on screen')
  console.log('PASS floating navigation and notebook shelf',width,height)
  await c.close()
}
} finally {await b.close()}
