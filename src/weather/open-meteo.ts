import type { Place } from './place'

/* The second of the three files in the app that call `fetch` — the third is
   the journal's prose pass, which is off unless a key has been pasted into
   Settings. This one used to say "and last", and that was true for as long as
   nothing in the app needed a model.

   Open-Meteo, and the reason is the fourth sentence of the architecture note:
   one person maintains this, in spare hours, for years. It needs no API key,
   so there is no secret to keep out of the bundle and nothing to rotate; no
   account, so there is nothing to be locked out of; and no attribution widget
   to carry. Every alternative wanted a key, and a key in a client-side build
   is a key in public anyway — which would have meant a server, for weather.

   Same discipline as `src/sync/transport.ts`: nothing above this file knows a
   network exists, every failure leaves the app exactly as it was, and a failure
   here costs one line of chrome. */

export type Unit = 'C' | 'F'

export interface DailyForecast {
  date: string
  code: number
  high: number
  low: number
  rainChance?: number
  /* The rest of what Timepage's day card shows (December 2026). All
     optional: a reading cached before they were asked for still renders,
     and a field the service leaves out is a line the card leaves out. */
  sunrise?: string
  sunset?: string
  uv?: number
  wind?: number
  /* Degrees the wind comes from. */
  windFrom?: number
  humidityLow?: number
  humidityHigh?: number
}

export interface Reading {
  temp: number
  high: number
  low: number
  /* WMO code — `conditionFamily` turns it into the drawing shown, and
     `conditionWord` into the name that drawing answers to. */
  code: number
  /* Open-Meteo's own `is_day`, which is 1 or 0 and becomes this. A sun at
     nine in the evening is simply wrong, and sunrise where you are is not
     something a clock in the browser can work out. */
  isDay: boolean
  unit: Unit
  /* When this was fetched, so staleness is the store's business and not a
     guess made at render time. */
  at: number
  daily: DailyForecast[]
}

const FORECAST = 'https://api.open-meteo.com/v1/forecast'
const GEOCODE = 'https://geocoding-api.open-meteo.com/v1/search'

async function ask(url: string, signal?: AbortSignal): Promise<unknown> {
  const response = await fetch(url, { signal })
  if (!response.ok) throw new Error(`weather answered ${response.status}`)
  return response.json()
}

function num(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

export async function forecast(
  place: Place,
  unit: Unit,
  signal?: AbortSignal,
): Promise<Reading | null> {
  const query = new URLSearchParams({
    latitude: String(place.lat),
    longitude: String(place.lon),
    current: 'temperature_2m,weather_code,is_day',
    daily:
      'temperature_2m_max,temperature_2m_min,weather_code,precipitation_probability_max,sunrise,sunset,uv_index_max,wind_speed_10m_max,wind_direction_10m_dominant,relative_humidity_2m_max,relative_humidity_2m_min',
    timezone: 'auto',
    forecast_days: '14',
  })
  if (unit === 'F') {
    query.set('temperature_unit', 'fahrenheit')
    query.set('wind_speed_unit', 'mph')
  }

  const body = (await ask(`${FORECAST}?${query}`, signal)) as {
    current?: { temperature_2m?: unknown; weather_code?: unknown; is_day?: unknown }
    daily?: Record<string, unknown[] | undefined> & { time?: unknown[] }
  }

  const temp = num(body.current?.temperature_2m)
  const code = num(body.current?.weather_code)
  const high = num(body.daily?.temperature_2m_max?.[0])
  const low = num(body.daily?.temperature_2m_min?.[0])
  /* A reading missing its current temperature is not a reading. The day's
     range is allowed to be absent — some places, some hours — and the line
     simply says less rather than nothing. */
  if (temp === null || code === null) return null

  const daily: DailyForecast[] = []
  for (let i = 0; i < 16; i++) {
    const date = body.daily?.time?.[i]
    const dayCode = num(body.daily?.weather_code?.[i])
    const dayHigh = num(body.daily?.temperature_2m_max?.[i])
    const dayLow = num(body.daily?.temperature_2m_min?.[i])
    if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) || dayCode === null || dayHigh === null || dayLow === null) continue
    const rainChance = num(body.daily?.precipitation_probability_max?.[i])
    const field = (key: string) => num(body.daily?.[key]?.[i])
    /* Sunrise and sunset come as local "YYYY-MM-DDTHH:MM"; the card wants
       the clock only. */
    const clockOf = (key: string) => {
      const v = body.daily?.[key]?.[i]
      return typeof v === 'string' && /T\d{2}:\d{2}/.test(v) ? v.slice(11, 16) : undefined
    }
    const extra: Partial<DailyForecast> = {
      sunrise: clockOf('sunrise'),
      sunset: clockOf('sunset'),
      uv: field('uv_index_max') ?? undefined,
      wind: field('wind_speed_10m_max') ?? undefined,
      windFrom: field('wind_direction_10m_dominant') ?? undefined,
      humidityLow: field('relative_humidity_2m_min') ?? undefined,
      humidityHigh: field('relative_humidity_2m_max') ?? undefined,
    }
    for (const k of Object.keys(extra) as (keyof DailyForecast)[]) if (extra[k] === undefined) delete extra[k]
    daily.push({ date, code: dayCode, high: dayHigh, low: dayLow, ...(rainChance === null ? {} : { rainChance }), ...extra })
  }

  return {
    temp,
    code,
    /* Missing, on a service that has never once left it out, would still be
       daylight rather than nothing — the sun is the commoner half of the day
       and the wrong drawing is a smaller failure than no line at all. */
    isDay: num(body.current?.is_day) !== 0,
    high: high ?? temp,
    low: low ?? temp,
    unit,
    at: Date.now(),
    daily,
  }
}

export interface Found extends Place {
  label: string
}

/* For the Settings fallback: a name typed by hand becomes coordinates. Same
   service, same absence of a key. */
export async function geocode(name: string, signal?: AbortSignal): Promise<Found[]> {
  const trimmed = name.trim()
  if (trimmed.length < 2) return []
  const query = new URLSearchParams({ name: trimmed, count: '5', format: 'json' })
  const body = (await ask(`${GEOCODE}?${query}`, signal)) as {
    results?: {
      name?: string
      latitude?: number
      longitude?: number
      country?: string
      admin1?: string
    }[]
  }
  return (body.results ?? [])
    .filter((r) => num(r.latitude) !== null && num(r.longitude) !== null && r.name)
    .map((r) => ({
      lat: r.latitude as number,
      lon: r.longitude as number,
      /* "York, North Yorkshire, United Kingdom" is how you tell one York from
         the other four the search will have found. */
      label: [r.name, r.admin1, r.country].filter(Boolean).join(', '),
      chosen: true,
    }))
}
