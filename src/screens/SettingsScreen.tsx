import { WorkCalendar } from '../components/WorkCalendar'
import { WidgetPanel } from '../widgets/WidgetPanel'
import { ColorTray } from '../components/ColorTray'
import { COLOR_NAMES, colorName, themeRamp } from '../lib/theme'
import { COVER_COLORS } from '../lib/model'
import { Icon } from '../components/Icon'
import { useEffect, useRef, useState } from 'react'
import { requestPersistence, storageEstimate } from '../lib/db'
import { exportNotebook, exportShelf } from '../lib/export'
import { type ImportReport, importFiles } from '../lib/import'
import { bytes, countLabel } from '../lib/format'
import type { NotebookId } from '../lib/model'
import { useAllNotebooks } from '../lib/notebooks'
import { setSettings, useSettings } from '../lib/settings'
import { navigate, to } from '../lib/router'
import { JournalPanel } from '../components/JournalPanel'
import { SyncPanel } from '../components/SyncPanel'
import { SienaConnectPanel } from '../components/SienaConnectPanel'
import { DavisAgenda } from '../components/DavisAgenda'
import { AppleCalendar } from '../components/AppleCalendar'
import { CalendarToggles } from '../components/CalendarToggles'
import { WeatherPanel } from '../components/WeatherPanel'

/* What an inset actually comes out as. A custom property reports the text it
   was given, not the length it resolves to, so the only honest answer is a box
   that is one inset tall. */
function measure(token: string): number {
  const probe = document.createElement('div')
  probe.style.cssText = `position:absolute;visibility:hidden;height:var(${token})`
  document.body.appendChild(probe)
  const height = Math.round(probe.getBoundingClientRect().height)
  probe.remove()
  return height
}

/* The report in the interface's own register: labels, not sentences, and
   nothing at all when a part of it is zero. */
function importLine(r: ImportReport): string {
  const parts: string[] = []
  if (r.added) parts.push(`${countLabel(r.added, 'page')} in`)
  if (r.replaced) parts.push(`${r.replaced} replaced`)
  if (r.skipped) parts.push(`${r.skipped} already here`)
  if (r.pictures) parts.push(countLabel(r.pictures, 'picture'))
  if (r.notebooks) parts.push(`${countLabel(r.notebooks, 'notebook')} added`)
  if (r.events) parts.push(`${countLabel(r.events, 'event')} restored`)
  if (r.sienaItems) parts.push(`${countLabel(r.sienaItems, 'Siena item')} restored`)
  return parts.length ? parts.join(' · ') : 'nothing new'
}

export function SettingsScreen() {
  const settings = useSettings()
  const [colors, setColors] = useState(false)
  const [specimen, setSpecimen] = useState<'calendar' | 'notebook'>('calendar')
  const tint = settings.calendarColor || undefined
  const ramp = tint ? themeRamp(tint) : undefined
  /* Every notebook here, the journal included: a backup that leaves out the
     one notebook nothing else can rebuild is not a backup. */
  const books = useAllNotebooks()
  const [persisted, setPersisted] = useState<boolean | null>(null)
  const [usage, setUsage] = useState<string>('—')
  const [screen, setScreen] = useState<string[]>([])
  const filesRef = useRef<HTMLInputElement>(null)
  const [imported, setImported] = useState<string | null>(null)
  const [importing, setImporting] = useState(false)

  useEffect(() => {
    void navigator.storage?.persisted?.().then((v) => setPersisted(v))
    void storageEstimate().then((e) => {
      if (e) setUsage(bytes(e.usage))
    })
  }, [])

  /* Read after paint, and again whenever the window moves under us, so the
     numbers are what the app is actually living with. */
  /* Read through whatever cache this device is holding rather than from the
     network: the question is "what is this phone actually running", and a
     fresh copy from the server answers a different one. */
  const [swVersion, setSwVersion] = useState('reading')
  useEffect(() => {
    fetch('/sw.js')
      .then((r) => r.text())
      .then((t) => setSwVersion(t.match(/VERSION = '([^']+)'/)?.[1] ?? 'unknown'))
      .catch(() => setSwVersion('unreachable'))
  }, [])

  useEffect(() => {
    const read = () => {
      const vv = window.visualViewport
      const root = document.getElementById('root')?.getBoundingClientRect()
      const style = getComputedStyle(document.documentElement)
      const app = style.getPropertyValue('--app-height')
      const overlay = style.getPropertyValue('--browser-bottom')
      /* If this reads 0 on a device with a home indicator, `viewport-fit=cover`
         isn't taking and iOS is painting outside the viewport rather than the
         app coming up short — a different problem with a different fix.

         Measured rather than read: `--safe-bottom` is a `max()` of two other
         tokens, and a custom property hands back its own text rather than the
         pixels it lands on. A box an inset tall is the only way to ask. */
      const safe = measure('--safe-bottom')
      /* The two elements the system might sample to paint the strip it keeps
         outside the layout viewport. Four attempts at that band were spent
         arguing about which one it reads; printing both ends the argument on
         whichever device is actually showing it. The inset is measured apart
         from `--safe-bottom`, because the token is a `max()` of it and
         `--browser-bottom`, and the two disagreeing is itself a finding. */
      const paint = (el: Element) => getComputedStyle(el).backgroundColor
      const insetBottom = measure('--raw-inset-bottom')
      /* A useful comparison, not proof of a strip below the app: screen and
         viewport sizes can differ for status bars, rotation, or browser UI. */
      const outside = Math.max(0, window.screen.height - window.innerHeight)
      setScreen([
        `window.innerHeight        ${window.innerHeight}`,
        `visualViewport.height     ${vv ? Math.round(vv.height) : '—'}`,
        `documentElement.client    ${document.documentElement.clientHeight}`,
        `screen.height             ${window.screen.height}`,
        `outside the view          ${outside}`,
        `--app-height              ${app.trim() || 'unset (pinned)'}`,
        `--browser-bottom          ${overlay.trim() || '—'}`,
        `--safe-bottom             ${safe}px`,
        `env(inset-top)            ${measure('--safe-top')}px`,
        `env(inset-bottom)         ${insetBottom}px`,
        `status-bar setting        ${document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]')?.getAttribute('content') ?? '—'}`,
        `html background           ${paint(document.documentElement)}`,
        `body background           ${paint(document.body)}`,
        `#root reaches             ${root ? Math.round(root.bottom) : '—'}`,
        `body reaches              ${Math.round(document.body.getBoundingClientRect().bottom)}`,
        `service worker            ${swVersion}`,
        `installed                 ${
          window.matchMedia('(display-mode: standalone)').matches ||
          (window.navigator as { standalone?: boolean }).standalone === true
        }`,
      ])
    }
    read()
    window.addEventListener('resize', read)
    window.visualViewport?.addEventListener('resize', read)
    return () => {
      window.removeEventListener('resize', read)
      window.visualViewport?.removeEventListener('resize', read)
    }
    /* The worker's version arrives from a fetch a moment after the first read,
       so the panel has to run again when it lands or it prints "reading"
       forever. */
  }, [swVersion])

  return (
    <div className="app settings-app">
      <header className="chrome">
        <h1 className="chrome-title">Settings</h1>
      </header>

      <div className="scroll">
        <nav className="settings-index" aria-label="Settings sections">
          <a href="#settings-colors">
            Appearance
          </a>
          <a href="#settings-sync">
            Sync
          </a>
          <a href="#settings-weather">
            Weather
          </a>
          <a href="#settings-widgets">
            Widgets
          </a>
          <a href="#settings-appearance">
            Notebook pages
          </a>
          <a href="#settings-calendar">
            Calendars
          </a>
          <a href="#settings-siena">
            Siena
          </a>
          <a href="#settings-backup">
            Backup
          </a>
        </nav>
        <div className="panel-card settings-sections">
          <section id="settings-colors" className="settings-card">
            <h2>Appearance</h2>
            <div className="field-specimen-controls" aria-label="Appearance preview">
              <button type="button" aria-label="Calendar preview" title="Calendar preview"
                aria-pressed={specimen === 'calendar'} onClick={() => setSpecimen('calendar')}><Icon name="calendar" /></button>
              <button type="button" aria-label="Notebook preview" title="Notebook preview"
                aria-pressed={specimen === 'notebook'} onClick={() => setSpecimen('notebook')}><Icon name="notebook" /></button>
            </div>
            {specimen === 'calendar' ? (
              <div className="field-specimen-calendar" aria-label="Sample calendar">
                <span>Tuesday</span><strong style={{ color: ramp?.soft }}>23</strong>
                <span className="field-specimen-event" style={{ background: ramp?.deep }}><b>9:30</b> Morning workshop</span>
              </div>
            ) : (
              <div className="field-specimen-notebook" aria-label="Sample notebook page" data-stock={settings.stock} data-pen={settings.pen}>
                <span>Field Notes</span><strong>The first morning</strong><span>Start with one good idea.</span>
              </div>
            )}
            <h3 className="settings-subhead">App color <span className="field-color-choice">{tint ? colorName(tint) : 'Follow notebook'}</span></h3>
            <div className="calendar-swatches" role="radiogroup" aria-label="App color">
              <button
                role="radio"
                aria-checked={settings.calendarColor === ''}
                className="calendar-swatch follow"
                onClick={() => setSettings({ calendarColor: '' })}
                title="Follow the notebook"
              >
                <span aria-hidden="true" />
                <small>Follow notebook</small>
              </button>
              {COVER_COLORS.map((c, i) => (
                <button
                  key={c}
                  role="radio"
                  aria-checked={settings.calendarColor.toLowerCase() === c.toLowerCase()}
                  className="calendar-swatch"
                  onClick={() => setSettings({ calendarColor: c })}
                  title={COLOR_NAMES[i]}
                >
                  <span aria-hidden="true" style={{ background: c }} />
                  <small>{COLOR_NAMES[i]}</small>
                </button>
              ))}
            </div>
            <button className="cream-button" onClick={() => setColors(true)}>
              Notebook cover
            </button>
          </section>
          <section id="settings-sync" className="settings-card">
            <SyncPanel />
          </section>
          <section id="settings-weather" className="settings-card">
            <WeatherPanel />
          </section>
          <section id="settings-widgets" className="settings-card">
            <WidgetPanel />
          </section>
          <section id="settings-appearance" className="settings-card">
            <h2>Notebook pages</h2>
            <div className="actions">
              <button
                className={`btn caps${settings.stock === 'night' ? ' on' : ''}`}
                onClick={() =>
                  setSettings({ stock: settings.stock === 'night' ? 'paper' : 'night' })
                }
              >
                Stock · {settings.stock}
              </button>
              <button
                className={`btn caps${settings.pen === 'felt' ? ' on' : ''}`}
                onClick={() => setSettings({ pen: settings.pen === 'felt' ? 'ink' : 'felt' })}
              >
                Pen · {settings.pen === 'felt' ? 'Grape Nuts' : 'Ink'}
              </button>
            </div>
            <div className="specimen" data-stock={settings.stock} data-pen={settings.pen}>
              <div className="specimen-leaf">
                <span className="specimen-text">The first morning</span>
              </div>
            </div>

            <details className="settings-journal">
              <summary>Journal</summary>
              <JournalPanel />
            </details>
          </section>
          <section id="settings-backup" className="settings-card">
            <h2>Backup</h2>
            <div className="actions">
              <button
                className="btn caps"
                onClick={() => void exportShelf()}
                aria-label="Whole shelf"
                title="Whole shelf"
              >
                Export everything
              </button>
              {books.map((book) => (
                <button
                  key={book.id}
                  className="btn caps"
                  onClick={() => void exportNotebook(book.id as NotebookId)}
                  aria-label={`Export ${book.name}`}
                >
                  {book.name}
                </button>
              ))}
            </div>

            <h2>Import</h2>
            <div className="actions">
              <button
                className="btn caps"
                disabled={importing}
                aria-label={importing ? 'Reading' : 'Choose files'}
                title="Import files"
                onClick={() => filesRef.current?.click()}
              >
                Import files
              </button>
              <input
                ref={filesRef}
                type="file"
                multiple
                accept=".md,.markdown,.txt,.zip,text/markdown,application/zip"
                style={{ display: 'none' }}
                aria-label="Import files"
                onChange={async (e) => {
                  const picked = Array.from(e.currentTarget.files ?? [])
                  e.currentTarget.value = ''
                  if (!picked.length) return
                  setImporting(true)
                  try {
                    setImported(importLine(await importFiles(picked)))
                  } catch {
                    setImported('could not read that')
                  } finally {
                    setImporting(false)
                  }
                }}
              />
            </div>
            {imported ? (
              <p className="meta" style={{ marginTop: 16 }} data-import-report>
                {imported}
              </p>
            ) : null}
          </section>
          <section id="settings-calendar" className="settings-card">
            <CalendarToggles />
            <AppleCalendar />
        <WorkCalendar />
          </section>
          <section id="settings-family-calendar" className="settings-card">
            <DavisAgenda />
          </section>
          <section id="settings-siena" className="settings-card">
            <SienaConnectPanel />
          </section>
          <details id="settings-advanced" className="settings-card settings-advanced">
            <summary>Advanced</summary>
            <h2>Storage</h2>
            <p>
              Pages live on this device in IndexedDB, and that is the primary store rather than
              a cache — the editor writes there and returns, and never waits on anything else.
              Deleted pages linger for thirty days before they go.
            </p>
            <div className="actions">
              <button
                className="btn caps"
                onClick={() => navigate(to.trash())}
                aria-label="Deleted pages"
                title="Deleted pages"
              >
                <Icon name="trash" />
              </button>
              <button
                className="btn caps"
                onClick={async () => setPersisted(await requestPersistence())}
                aria-label="Keep on device"
                title="Keep on device"
              >
                <Icon name="save" />
              </button>
            </div>
            <p className="meta" style={{ marginTop: 16 }}>
              {persisted === null ? 'checking' : persisted ? 'persistent' : 'best effort'} ·{' '}
              {usage} used
            </p>

            <h2>Screen</h2>
            <p className="meta" style={{ overflowWrap: 'anywhere' }}>
              App address:{' '}
              <span style={{ textTransform: 'none' }}>{window.location.origin}</span>
            </p>
            <p>
              These measurements help compare the app’s window with the screen. A difference can
              come from the status bar, browser controls, keyboard, or installed-app behavior.
              The numbers alone do not show where a visible gap comes from; compare them with
              what is on the screen.
            </p>
            <p className="meta mono-block">
              {screen.map((line) => (
                <span key={line} style={{ display: 'block' }}>
                  {line}
                </span>
              ))}
            </p>

            <h2>Phase</h2>
            <p>
              Phase 2 — sync and device pairing. The mirror is a mirror, not the source of
              truth: the archive that matters is the one on this device and the folder of
              markdown an export puts on disk.
            </p>
          </details>
        </div>
      </div>
      {colors ? (
        <ColorTray
          notebook={settings.themeNotebook || settings.notebook}
          onClose={() => setColors(false)}
        />
      ) : null}
    </div>
  )
}
