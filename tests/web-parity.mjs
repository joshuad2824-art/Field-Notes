// Run against an unpaired localhost Vite server with synthetic browser contexts.
import { spawnSync } from 'node:child_process'
import assert from 'node:assert/strict'
const base = process.env.BASE || 'http://127.0.0.1:5188'
assert.ok(['127.0.0.1', 'localhost'].includes(new URL(base).hostname), 'Local synthetic data only')
const env = {...process.env, BASE:base, FIELD_NOTES_TEST_ORIGIN:base, FONT_MODE:'original'}
const tasks = [
  ['field-owner-font-matrix', {WIDTHS:'390,768,1440'}],
  ...[390,768,1440].map(width=>['field-release-controls',{WIDTH:String(width)}]),
  ...['calendar-toggles','black-sheet','agenda-month','field-calendar-design','field-icon-notebooks','field-st-john-notebook','event-compose-preview','work-calendar','work-placeholders','web-tablet-agenda','web-tablet-dock','web-tablet-input'].map(name=>[name,{}]),
]
for(const [name, extra] of tasks){
  const r = spawnSync(process.execPath,[`tests/${name}.mjs`],{env:{...env,...extra},stdio:'inherit'})
  if(r.status!==0) process.exit(r.status||1)
}
console.log('PASS shared Field Notes web parity')
