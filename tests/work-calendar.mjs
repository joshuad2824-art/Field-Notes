import assert from 'node:assert/strict'
import {decodeWork,visibleWorkEvents,WORK_SOURCE_CALENDAR} from '../src/work-calendar/wire.ts'
const row={source_calendar:WORK_SOURCE_CALENDAR,fetched_at:new Date().toISOString(),from_date:'2026-10-01',to_date:'2026-12-31',timezone:'America/Chicago',events:[{id:'fixture',title:'Test meeting',date:'2026-10-14',startTime:'08:30',endTime:'09:00',allDay:false}]}
const range={from:'2026-10-01',to:'2026-10-31'}
const result=decodeWork(row,range,'America/Chicago')
assert.equal(result.events.length,1)
assert.equal(result.stale,false)
assert.equal(result.truncated,false)
assert.equal(decodeWork({...row,fetched_at:'2020-01-01T00:00:00Z'},range,'America/Chicago').stale,true)
assert.equal(decodeWork(row,{from:'2027-01-01',to:'2027-01-31'},'America/Chicago').truncated,true)
assert.throws(()=>decodeWork({...row,source_calendar:'other@example.com'},range,'America/Chicago'))
assert.throws(()=>decodeWork({...row,events:[{...row.events[0],startTime:'25:00'}]},range,'America/Chicago'))
assert.throws(()=>decodeWork({...row,events:[{...row.events[0],date:'2026-02-30'}]},range,'America/Chicago'))
assert.throws(()=>decodeWork({...row,fetched_at:'invalid'},range,'America/Chicago'))
assert.throws(()=>decodeWork(row,range,'America/New_York'))
assert.deepEqual(decodeWork({...row,events:[]},range,'America/Chicago').events,[])
console.log('PASS scheduled work calendar: identity, timezone, dates, freshness, coverage, empty replacement')

const marked={...row.events[0],id:'marked',title:'Fictional optional recurring fixture',placeholder:true}
const regular={...row.events[0],id:'regular',title:'Fictional required meeting',placeholder:false}
const legacy={...row.events[0],id:'legacy',title:'Fictional unclassified fixture'}
const mixed=decodeWork({...row,events:[marked,regular,legacy]},range,'America/Chicago').events
assert.deepEqual(visibleWorkEvents(mixed).map(e=>e.id),['regular','legacy'])
assert.deepEqual(visibleWorkEvents(mixed,true).map(e=>e.id),['marked','regular','legacy'])
assert.equal(mixed.length,3,'no source deletion')
assert.throws(()=>decodeWork({...row,events:[{...marked,placeholder:'true'}]},range,'America/Chicago'))
assert.equal(visibleWorkEvents(decodeWork(row,range,'America/Chicago').events).length,1,'old snapshots remain visible')
console.log('PASS placeholder filter: explicit flag only, legacy visible, reversible, malformed data rejected')
