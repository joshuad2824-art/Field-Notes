import assert from 'node:assert/strict'
import { forecast } from '../src/weather/open-meteo.ts'
import { isoDay } from '../src/lib/format.ts'
import { eventToRow, rowToEvent, sameEvent, rowToSienaItem, sienaItemToRow, sameSienaItem } from '../src/sync/wire.ts'

const BASE = process.env.BASE ?? 'http://127.0.0.1:5173'

const event = { id: 'event-1', title: 'Lunch', date: '2026-09-22', startTime: '12:00', endTime: '13:00', location: 'Cafe', note: 'Bring notes', pageId: 'page-1', calendarTarget: 'Family', created: 100, updated: 101 }
assert.deepEqual(rowToEvent(eventToRow(event, 'vault')), event)
assert.equal(sameEvent(event, { ...event, title: 'Dinner' }), false)

const item = { id: 'item-1', type: 'note', title: 'Hello', body: 'A full note', created: 100, updated: 101, seenAt: 101 }
assert.deepEqual(rowToSienaItem(sienaItemToRow(item, 'vault')), item)
assert.equal(sameSienaItem(item, { ...item, seenAt: 102 }), false)

const originalFetch = globalThis.fetch
let asked = ''
globalThis.fetch = async (url) => {
  asked = String(url)
  return { ok: true, json: async () => ({
    current: { temperature_2m: 21, weather_code: 2, is_day: 1 },
    /* December 1: the calendar's timeline carries each day's sky and high,
       so the forecast asks for fourteen days, not seven. */
    daily: {
      time: Array.from({ length: 14 }, (_, i) => isoDay(new Date(2026, 8, 22 + i).getTime())),
      weather_code: [0, 1, 2, 3, 61, 80, 95, 0, 1, 2, 3, 61, 80, 95],
      temperature_2m_max: Array.from({ length: 14 }, (_, i) => 21 + i),
      temperature_2m_min: Array.from({ length: 14 }, (_, i) => 11 + i),
      precipitation_probability_max: Array.from({ length: 14 }, (_, i) => i * 5),
    },
  }) }
}
try {
  const reading = await forecast({ lat: 1, lon: 2, chosen: true }, 'C')
  assert.equal(new URL(asked).searchParams.get('forecast_days'), '14')
  assert.equal(reading?.daily.length, 14)
  assert.equal(reading?.daily[0].date, '2026-09-22')
  assert.equal(reading?.daily[13].date, '2026-10-05') // across the month's end
  assert.equal(reading?.daily[6].rainChance, 30)
  assert.equal(reading?.daily[13].rainChance, 65)
  assert.equal(reading?.daily[13].high, 34)
} finally { globalThis.fetch = originalFetch }
console.log('PASS  event and inbox rows roundtrip; weather parses fourteen days')

