import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { useMediaQuery } from '../lib/media'
import { firstNotebookId, notebookOf, isWorkshopNotebook } from '../lib/notebooks'
import { setSettings, useSettings } from '../lib/settings'
import { navigate, parentOf, to, up, useRoute, type Route } from '../lib/router'
import { showCalendarMonth, selectCalendarDate, useCalendarView, useCalendarLens, setCalendarLens, calendarLenses } from '../lib/calendar-view'
import { createPage, getPage, livePages } from '../lib/db'
import { getEvent } from '../lib/events'
import { collectWeek, lastWeekAt } from '../lib/journal'
import { isoDay } from '../lib/format'
import { JOURNAL_NOTEBOOK } from '../lib/model'
import { useLive } from '../lib/useLive'
import { closeTop, useDismiss } from '../lib/dismiss'
import { applyTheme, coverColor, APP_CANVAS } from '../lib/theme'
import { EventCard } from './EventCard'
import { closeEventCard } from '../lib/event-card'
import { AskSiena } from './AskSiena'
import { Icon } from './Icon'
import { NotebookManager } from './NotebookManager'
import { ShelfMenu } from './NotebookSwitcher'
import { MonthPanel } from './MonthPanel'
import { QuickNote } from './QuickNote'
import { RouteLink } from './DeskHeader'
import { setEdgeColor } from '../lib/themecolor'
import { SyncMark } from './SyncMark'
import { useKeyboardOpen } from '../lib/viewport'
import { AFTER_SCROLL_MS, HOLD_MS, REACH_PX, SETTLE_MS, travel, type Travel } from '../lib/pill-scroll'
import { ColorTray } from './ColorTray'

/* What a screen can ask of the frame: the back rooms and the quick note live
   here, once, rather than in every screen that offers them. */
interface FrameApi {
  quickNote: () => void
  manage: (focus?: string) => void
}
const FrameContext = createContext<FrameApi | null>(null)
export function useExternalRail() {
  return useContext(FrameContext) !== null
}
export function useFrame() {
  return useContext(FrameContext)
}

const editable = (el: Element | null) =>
  !!el &&
  ((el as HTMLElement).isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))

type Plus =
  | { kind: 'run'; label: string; run: () => void }
  | { kind: 'save'; label: string; run: () => void }
  | { kind: 'choose' }
  | { kind: 'off' }

export function ApprovedFrame({ notebook, children }: { notebook: string; children: ReactNode }) {
  const desktop = useMediaQuery('(min-width: 1200px)'),
    settings = useSettings(),
    keyboard = useKeyboardOpen(),
    route = useRoute(),
    calendar = useCalendarView(),
    lens = useCalendarLens()
  const [asking, setAsking] = useState(false),
    [manage, setManage] = useState<{ focus?: string } | null>(null),
    [colors, setColors] = useState(false),
    [chooser, setChooser] = useState(false),
    [quick, setQuick] = useState(false),
    [receded, setReceded] = useState(false),
    [notice, setNotice] = useState(''),
    [undoable, setUndoable] = useState<{ text: string; undo: () => void } | null>(null),
    [chooserAt, setChooserAt] = useState<{ left: number; bottom: number } | null>(null),
    [expanded, setExpanded] = useState(false),
    [calendarMenu, setCalendarMenu] = useState(false),
    [shelf, setShelf] = useState<{ left: number; bottom: number } | null>(null),
    [resting, setResting] = useState(false)
  const swipe = useRef<{ y: number; raised: boolean } | null>(null)
  useEffect(() => {
    if (route.name !== 'quick-note') return
    setQuick(true)
    navigate(to.overview(), { replace: true })
  }, [route.name])
  const addRef = useRef<HTMLButtonElement>(null)
  const navRef = useRef<HTMLElement>(null)
  const calendarTrigger = useRef<HTMLButtonElement>(null)
  const calendarChoices = useRef<HTMLElement>(null)
  useEffect(() => {
    if (calendarMenu) calendarChoices.current?.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus()
  }, [calendarMenu])
  const pageId = route.name === 'page' || route.name === 'plan' || route.name === 'review' ? route.id : ''
  const page = useLive(() => (pageId ? getPage(pageId) : Promise.resolve(undefined)), [pageId], undefined)
  const eventId = route.name === 'event' ? route.id : ''
  const event = useLive(() => (eventId ? getEvent(eventId) : Promise.resolve(undefined)), [eventId], undefined)
  const pages = useLive(livePages, [], [])
  const routeBook =
    route.name === 'notebook' || route.name === 'notebook-desk' ? route.notebook : page?.notebook
  const activeBook = notebookOf(routeBook ?? settings.themeNotebook)
  const themeBook = activeBook?.id ?? notebook
  const workshopPage =
    (route.name === 'page' && !!page && isWorkshopNotebook(page.notebook)) ||
    (route.name === 'notebook' && !!route.list)
  const notebookView = ['notebook', 'page', 'review'].includes(route.name)
  const home = ['overview', 'shelf'].includes(route.name),
    workshop = ['workshop', 'plans', 'plan'].includes(route.name) || workshopPage,
    calendarView = ['calendar', 'day', 'event', 'event-new'].includes(route.name)
  useEffect(() => {
    if (routeBook && routeBook !== settings.themeNotebook) setSettings({ themeNotebook: routeBook })
  }, [routeBook, settings.themeNotebook])
  /* One colour for the app (Settings → App color, stored as calendarColor
     from when only the calendar wore it). Every room that is not a notebook
     wears it — Today, the calendar, Settings, Search, From Siena,
     Reminders, Trash, the Archive, Theology. A notebook, its pages and the
     St. John desk wear their own covers; the Workshop keeps its wood.
     '' follows the notebook everywhere, as before December 2026. */
  const inNotebook = !!routeBook || route.name === 'notebook-desk'
  const appColored = !inNotebook && !workshop
  const themeColor = appColored && settings.calendarColor ? settings.calendarColor : activeBook?.color
  useEffect(() => {
    applyTheme(themeColor)
    setEdgeColor(
      ['workshop', 'plans', 'plan'].includes(route.name)
        ? '#2A2622'
        : appColored
          ? APP_CANVAS
          : '#001011',
    )
  }, [themeColor, route.name, appColored])
  useEffect(() => {
    setColors(false)
    closeEventCard()
    setChooser(false)
    setExpanded(false)
    setCalendarMenu(false)
    setShelf(null)
    if (route.name === 'calendar' && route.month) showCalendarMonth(route.month)
    if (route.name === 'day') selectCalendarDate(route.iso)
  }, [location.pathname])

  /* ← is up, to a fixed parent, never "wherever the browser was". */
  const parent = parentOf(route, {
    pageHome: page
      ? isWorkshopNotebook(page.notebook)
        ? to.workshop()
        : to.notebookReadingHome(page.notebook)
      : undefined,
    eventDate: event?.date,
  })
  const goUp = () => {
    if (closeTop()) return
    if (parent) up(parent)
  }
  const latestUp = useRef(goUp)
  latestUp.current = goUp

  const rooms = [
    { label: 'Today', icon: 'overview' as const, href: to.overview(), active: home },
    {
      label: 'Notebooks',
      icon: 'notebook' as const,
      href: to.notebookHome(notebook),
      active: (notebookView && !workshopPage) || route.name === 'notebook-desk',
    },
    { label: 'Calendar', icon: 'calendar' as const, href: to.calendar(calendar.month), active: calendarView },
    { label: 'Workshop', icon: 'workshop' as const, href: to.workshop(), active: workshop },
    { label: 'From Siena', icon: 'from-siena' as const, href: to.fromSiena(), active: route.name === 'from-siena' },
    /* Sixth, so ⌘1–5 keep the rooms they always opened; ⌘6 is Reminders. */
    { label: 'Reminders', icon: 'reminders' as const, href: to.reminders(), active: route.name === 'reminders' },
  ]
  const latestRooms = useRef(rooms)
  latestRooms.current = rooms

  /* + makes the obvious thing for the room it is in. A page is made
     directly, as the list's own button always did: the /new capture route
     folds two captures inside a second into one, which is right for a
     Shortcut and wrong for a second deliberate tap. */
  const newPage = (book: string) =>
    void createPage(book).then((made) => navigate(to.page(made.id)))
  const reviewLastWeek = async () => {
    try {
      const done = await collectWeek(lastWeekAt())
      navigate(to.page(done.id))
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Could not open the weekly review.')
    }
  }
  /* While an event's form is open, + is its ✓: the obvious thing to do on a
     form is to keep it. The screen says when its form is open and what saving
     it is called (an event or a whole series). */
  const [eventForm, setEventForm] = useState('')
  useEffect(() => {
    const open = (e: Event) => setEventForm((e as CustomEvent<string>).detail || '')
    window.addEventListener('field-notes:event-form', open)
    return () => window.removeEventListener('field-notes:event-form', open)
  }, [])
  const saveEvent = () => window.dispatchEvent(new Event('field-notes:save-event'))

  const plus: Plus = (() => {
    if (quick) return { kind: 'off' }
    switch (route.name as Route['name']) {
      case 'notebook':
      case 'notebook-desk':
      case 'page':
      case 'review': {
        const book = routeBook ?? notebook
        if (book === JOURNAL_NOTEBOOK)
          return { kind: 'run', label: 'Review last week', run: () => void reviewLastWeek() }
        return { kind: 'run', label: 'New page', run: () => newPage(book) }
      }
      case 'calendar':
      case 'day':
        return { kind: 'run', label: 'New event', run: () => navigate(to.newEvent(calendar.selected)) }
      case 'event': {
        if (eventForm) return { kind: 'save', label: eventForm, run: saveEvent }
        const day = route.name === 'event' ? (route.occurrence ?? event?.date ?? calendar.selected) : ''
        return { kind: 'run', label: 'New event', run: () => navigate(to.newEvent(day)) }
      }
      case 'event-new':
        return { kind: 'save', label: eventForm || 'Save event', run: saveEvent }
      case 'reminders':
        return {
          kind: 'run',
          label: 'New reminder',
          run: () => window.dispatchEvent(new Event('field-notes:new-reminder')),
        }
      case 'workshop':
      case 'plans':
      case 'plan':
        return {
          kind: 'run',
          label: 'New plan',
          run: () => window.dispatchEvent(new CustomEvent('field-notes:workshop-action', { detail: 'plan' })),
        }
      default:
        return { kind: 'choose' }
    }
  })()

  /* The pill recedes when nothing is reaching for it: while scrolling down
     and while typing. Under a mouse at rest it no longer leaves — after three
     still seconds it dims where it is, and any movement brings it back to
     full (October 13, third pass: on a desk a pill that vanished while you
     read and returned at every twitch read as flicker). It returns from a
     recede on scroll up, at the end of a scroll, on the mouse reaching for
     it, or a tap on the bar.

     October 14: "scroll up" and "down" are runs, not nudges, and a verdict
     holds for half a second before a scroll may reverse it. The rules are in
     lib/pill-scroll.ts, where the reasons are. What is left here is only the
     wiring: which events count, and what counts as quiet. */
  const held = chooser || expanded || calendarMenu || !!shelf
  const heldRef = useRef(held)
  heldRef.current = held
  const recededRef = useRef(receded)
  recededRef.current = receded
  useEffect(() => {
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)')
    let idle = 0,
      settle = 0,
      turned = -Infinity, // when a scroll last changed the pill
      scrolled = -Infinity, // when anything last scrolled
      reach: { x: number; y: number } | null = null
    const put = (value: boolean) => {
      if (recededRef.current === value) return
      recededRef.current = value
      setReceded(value)
    }
    const recede = () => {
      if (!heldRef.current) put(true)
    }
    const rest = () => {
      if (!heldRef.current) setResting(true)
    }
    const arm = () => {
      clearTimeout(idle)
      if (fine.matches) idle = window.setTimeout(rest, 3000)
    }
    const show = () => {
      put(false)
      setResting(false)
      arm()
    }
    const travels = new WeakMap<EventTarget, Travel>()
    const scroll = (e: Event) => {
      const el = (e.target === document ? document.scrollingElement : e.target) as Element | null
      if (!el || !('scrollTop' in el)) return
      const now = performance.now()
      scrolled = now
      /* Held between the ends: a spring past either is not the reader going up. */
      const top = Math.max(0, Math.min(el.scrollTop, el.scrollHeight - el.clientHeight))
      const { next, verdict } = travel(travels.get(el), top)
      travels.set(el, next)
      /* Reading is not resting: the dim waits for the scrolling to stop too. */
      arm()
      if (verdict && now - turned >= HOLD_MS) {
        const wanted = verdict === 'down'
        if (wanted !== recededRef.current && (!wanted || !heldRef.current)) {
          turned = now
          if (wanted) recede()
          else show()
        }
      }
      clearTimeout(settle)
      settle = window.setTimeout(show, SETTLE_MS)
    }
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return
      /* A mouse move just after a scroll is the browser refreshing what is under
         the pointer, or a hand on the wheel; the end of the scroll brings the
         pill back soon enough. */
      if (performance.now() - scrolled < AFTER_SCROLL_MS) return
      /* Counted from where the pointer last reached, so a slow drift adds up
         and a tremor does not. */
      if (reach && Math.hypot(e.clientX - reach.x, e.clientY - reach.y) < REACH_PX) return
      reach = { x: e.clientX, y: e.clientY }
      show()
    }
    const type = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if ((e.key.length === 1 || e.key === 'Backspace' || e.key === 'Enter') && editable(e.target as Element)) {
        /* Whatever the page scrolls to keep the caret in view is the typing
           moving it, and must not bring the pill back mid-sentence. */
        clearTimeout(settle)
        recede()
      }
    }
    window.addEventListener('scroll', scroll, { capture: true, passive: true })
    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('keydown', type, true)
    arm()
    return () => {
      clearTimeout(idle)
      clearTimeout(settle)
      window.removeEventListener('scroll', scroll, true)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('keydown', type, true)
    }
  }, [])
  useEffect(() => {
    if (held) {
      setReceded(false)
      setResting(false)
    }
  }, [held])

  /* Keyboard: Esc closes what is open (lib/dismiss), then the editor lets go
     of the caret (CodeMirror), and only then goes up. ⌘↑ goes up when no field
     holds the caret. ⌘1–5 open the rooms in an installed app; ⌃1–5 too, since
     a browser tab keeps ⌘1–9 for itself. */
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.isComposing) return
      /* A native modal dialog takes Escape for itself. */
      if (document.querySelector('dialog[open]')) return
      const active = document.activeElement
      if (e.key === 'Escape' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        if (editable(active)) {
          ;(active as HTMLElement).blur()
          return
        }
        e.preventDefault()
        latestUp.current()
        return
      }
      if (!(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey) return
      if (e.key === 'ArrowUp' && !editable(active)) {
        e.preventDefault()
        latestUp.current()
        return
      }
      if (/^[1-6]$/.test(e.key)) {
        e.preventDefault()
        navigate(latestRooms.current[Number(e.key) - 1].href)
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])

  useDismiss(chooser, () => setChooser(false))
  useDismiss(expanded, () => setExpanded(false))
  const closeCalendarMenu = () => {
    setCalendarMenu(false)
    calendarTrigger.current?.focus()
  }
  useDismiss(calendarMenu, closeCalendarMenu)
  useDismiss(!!shelf, () => setShelf(null))
  useDismiss(colors, () => setColors(false))
  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(''), 6000)
    return () => clearTimeout(timer)
  }, [notice])

  /* Something just done that can be taken back — a page deleted, for one.
     Said once near the pill for six seconds, with Undo; it survives the
     navigation that usually follows (November 2026). */
  useEffect(() => {
    const said = (e: Event) => setUndoable((e as CustomEvent<{ text: string; undo: () => void }>).detail)
    window.addEventListener('field-notes:undoable', said)
    return () => window.removeEventListener('field-notes:undoable', said)
  }, [])
  useEffect(() => {
    if (!undoable) return
    const timer = window.setTimeout(() => setUndoable(null), 6000)
    return () => clearTimeout(timer)
  }, [undoable])

  const api: FrameApi = {
    quickNote: () => setQuick(true),
    manage: (focus) => setManage({ focus }),
  }
  const shownBook = routeBook ?? notebook
  /* ← keeps its slot on every route, and is a mark only where there is
     somewhere up to go. */
  const showUp = !!parent

  const currentLens = route.name === 'day' ? 'day' : lens
  const lensIcon = calendarLenses.find(([id]) => id === currentLens)?.[2] ?? 'calendar'
  const pickCalendarView = (picked: (typeof calendarLenses)[number][0]) => {
    closeCalendarMenu()
    if (picked === 'day') {
      if (route.name !== 'day') navigate(to.day(calendar.selected))
    } else {
      setCalendarLens(picked)
      if (route.name !== 'calendar') navigate(to.calendar(calendar.month))
    }
  }

  /* The back rooms, under the rooms in the pill's one sheet. */
  const backRooms = (close: () => void) => [
    <RouteLink key="search" href={to.search()} onClick={close}>
      Search
    </RouteLink>,
    <button
      key="colors"
      onClick={() => {
        close()
        setColors(true)
      }}
    >
      Colors
    </button>,
    <button
      key="manage"
      onClick={() => {
        close()
        setManage({})
      }}
    >
      Manage notebooks
    </button>,
    <button
      key="siena"
      onClick={() => {
        close()
        setAsking(true)
      }}
    >
      Ask Siena
    </button>,
    <RouteLink key="archive" href={to.archive()} onClick={close}>Archive</RouteLink>,
    <RouteLink key="trash" href={to.trash()} onClick={close}>
      Trash
    </RouteLink>,
    <RouteLink key="settings" href={to.settings()} onClick={close}>
      Settings
    </RouteLink>,
  ]
  const chooserBook = notebookOf(notebook)
  const openShelf = () => {
    const r = navRef.current?.getBoundingClientRect()
    setChooser(false)
    setExpanded(false)
    setCalendarMenu(false)
    setShelf(r ? { left: r.left + r.width / 2, bottom: innerHeight - r.top + 12 } : { left: innerWidth / 2, bottom: 96 })
  }
  /* Notebooks from inside a notebook opens the shelf rather than reopening
     the notebook you are already in. */
  const roomTap = (e: React.MouseEvent, d: (typeof rooms)[number]) => {
    if (d.label === 'Notebooks' && d.active) {
      e.preventDefault()
      openShelf()
      return
    }
    setExpanded(false)
    setCalendarMenu(false)
  }

  return (
    <FrameContext.Provider value={api}>
      <div
        className={`approved-application redesign-application route-${route.name}${keyboard ? ' keyboard-open' : ''}${workshop ? ' workshop-room' : ''}`}
      >
        <a
          className="fn-skip"
          href="#desk-heading"
          onClick={(e) => {
            e.preventDefault()
            const heading = document.querySelector<HTMLElement>('#desk-heading, main h1, .cm-content, main')
            if (heading && !heading.isContentEditable) heading.tabIndex = -1
            heading?.focus()
          }}
        >
          Skip to content
        </a>
        {desktop && notebookView && settings.rail ? (
          /* December 3: the notebooks' left column is the calendar's docked
             month (Joshua). The notebook's name at the head of its list is
             the switcher, so the column no longer has to be one. A day opens
             the calendar on that day; the two views open the calendar. */
          <div className="board-sidebar notebook-month">
            <MonthPanel
              docked
              away
              open
              around={isoDay()}
              onClose={() => {}}
              onGo={(day) => navigate(to.day(day))}
            />
          </div>
        ) : null}
        <div className="approved-content">{children}</div>
        <EventCard />
        {home ? (
          <div className="board-sync">
            <SyncMark />
          </div>
        ) : null}
        {!keyboard ? (
          <>
            <nav
              ref={navRef}
              className={`floating-nav steady${receded ? ' receded' : ''}${resting ? ' resting' : ''}${quick ? ' above-quick' : ''} compact dock-navigation${expanded ? ' expanded' : ''}`}
              aria-label="Primary navigation"
              onFocus={() => {
                setReceded(false)
                setResting(false)
              }}
              /* A short swipe up on the pill raises the sheet, and the tap
                 that ends it does nothing else. */
              onPointerDown={(e) => {
                swipe.current = { y: e.clientY, raised: false }
              }}
              onPointerMove={(e) => {
                const s = swipe.current
                if (!s || s.raised || s.y - e.clientY < 24) return
                s.raised = true
                setChooser(false)
                setShelf(null)
                setCalendarMenu(false)
                setExpanded(true)
              }}
              onPointerUp={() => {
                if (!swipe.current?.raised) swipe.current = null
              }}
              onClickCapture={(e) => {
                if (swipe.current?.raised) {
                  e.preventDefault()
                  e.stopPropagation()
                }
                swipe.current = null
              }}
            >
              <div className="dock-rooms">
                {rooms.slice(0, 2).map(d => <RouteLink key={d.label} href={d.href}
                  title={d.label} aria-label={d.label} aria-current={d.active ? 'page' : undefined}
                  onClick={e => roomTap(e, d)}><Icon name={d.icon} /></RouteLink>)}
              </div>
              <div className="dock-context">
                {showUp && !['calendar', 'overview', 'shelf'].includes(route.name) && (
                  <button className="pill-up" onClick={goUp} aria-label="Up" title="Up"><Icon name="back" /></button>
                )}
                {route.name === 'calendar' || route.name === 'day' ? (
                  <button ref={calendarTrigger} type="button" className="dock-calendar-active" aria-label="Calendar views"
                    aria-controls={calendarMenu ? 'dock-calendar-views' : undefined} aria-expanded={calendarMenu}
                    title="Calendar views" onClick={() => {
                      setChooser(false); setShelf(null); setExpanded(false); setCalendarMenu(!calendarMenu)
                    }}><Icon name={lensIcon} /></button>
                ) : (
                  <RouteLink href={rooms[2].href} aria-label="Calendar" title="Calendar"
                    aria-current={calendarView ? 'page' : undefined} onClick={e => roomTap(e, rooms[2])}><Icon name="calendar" /></RouteLink>
                )}
                <button className="pill-room" type="button" aria-label="More" aria-haspopup="dialog" aria-expanded={expanded}
                  title="More" onClick={() => {
                    setChooser(false); setShelf(null); setCalendarMenu(false); setExpanded(!expanded)
                  }}><Icon name="more" /></button>
              </div>
              {plus.kind === 'off' ? (
                <button className="pill-add" aria-label="Add" aria-disabled="true" onClick={() => {}}>
                  <Icon name="add" />
                </button>
              ) : plus.kind === 'save' ? (
                <button className="pill-add pill-save" aria-label="Save event" onClick={plus.run}>
                  <Icon name="done" />
                </button>
              ) : plus.kind === 'choose' ? (
                <button
                  ref={addRef}
                  className={`pill-add${chooser ? ' on' : ''}`}
                  aria-label="Add"
                  aria-haspopup="menu"
                  aria-expanded={chooser}
                  onClick={() => {
                    setShelf(null)
                    setExpanded(false)
                    setCalendarMenu(false)
                    const r = navRef.current?.getBoundingClientRect()
                    if (r) setChooserAt({ left: r.left + r.width / 2, bottom: innerHeight - r.top + 12 })
                    setChooser(!chooser)
                  }}
                >
                  <Icon name="add" />
                </button>
              ) : (
                <button className="pill-add" aria-label={plus.label} onClick={plus.run}>
                  <Icon name="add" />
                </button>
              )}
            </nav>
            {calendarMenu && (
              <>
                <button className="nav-menu-scrim dock-calendar-scrim" aria-label="Close calendar views"
                  tabIndex={-1} onClick={closeCalendarMenu} />
                <nav ref={calendarChoices} id="dock-calendar-views" className="field-calendar-tools dock-calendar-views" aria-label="Calendar views">
                  {calendarLenses.map(([id, label, icon]) => (
                    <button key={id} type="button" aria-label={label} title={label}
                      aria-pressed={currentLens === id} onClick={() => pickCalendarView(id)}><Icon name={icon} /></button>
                  ))}
                </nav>
              </>
            )}
            {expanded ? (
              <>
                <button
                  className="nav-menu-scrim pill-sheet-scrim"
                  aria-label="Close rooms"
                  tabIndex={-1}
                  onClick={() => setExpanded(false)}
                />
                <div className="pill-sheet" role="dialog" aria-label="Go to">
                  <nav className="pill-sheet-rooms" aria-label="Rooms">
                    {rooms.map((d) => (
                      <RouteLink
                        key={d.label}
                        className={`${d.active ? 'active ' : ''}pill-${d.label.toLowerCase().replace(' ', '-')}`}
                        href={d.href}
                        aria-label={d.label}
                        title={d.label}
                        aria-current={d.active ? 'page' : undefined}
                        onClick={(e) => roomTap(e, d)}
                      >
                        <Icon name={d.icon} />
                      </RouteLink>
                    ))}
                  </nav>
                  <hr />
                  <nav className="pill-sheet-back" aria-label="App menu">
                    {backRooms(() => setExpanded(false))}
                  </nav>
                </div>
              </>
            ) : null}
            <button
              className={`pill-handle${receded ? ' shown' : ''}`}
              aria-label="Show navigation"
              tabIndex={receded ? 0 : -1}
              aria-hidden={!receded}
              onClick={() => setReceded(false)}
            >
              <span />
            </button>
          </>
        ) : null}
        {undoable && !notice ? (
          <p className="pill-notice pill-undoable" role="status">
            <span>{undoable.text}</span>
            <button
              onClick={() => {
                undoable.undo()
                setUndoable(null)
              }}
            >
              Undo
            </button>
          </p>
        ) : null}
        {notice ? (
          <p className="pill-notice" role="alert">
            {notice}
          </p>
        ) : null}
        {shelf ? (
          <>
            <button className="nav-menu-scrim quiet" aria-label="Close" tabIndex={-1} onClick={() => setShelf(null)} />
            <ShelfMenu current={shownBook} onDone={() => setShelf(null)} className="pill-shelf" style={shelf} />
          </>
        ) : null}
        {chooser ? (
          <>
            <button className="nav-menu-scrim quiet" aria-label="Close" tabIndex={-1} onClick={() => setChooser(false)} />
            {/* + says what it will make, and where a page will be filed. */}
            <div className="add-chooser labelled" role="menu" aria-label="Add" style={chooserAt ?? undefined}>
              <button
                role="menuitem"
                aria-label="New page"
                onClick={() => {
                  setChooser(false)
                  newPage(notebook)
                }}
              >
                <strong>Page</strong>
                <small>
                  <i style={{ background: coverColor(chooserBook?.color) }} />
                  {chooserBook?.name ?? 'Notebook'}
                </small>
              </button>
              <button
                role="menuitem"
                aria-label="New event"
                onClick={() => {
                  setChooser(false)
                  navigate(to.newEvent(isoDay()))
                }}
              >
                <strong>Event</strong>
                <small>today</small>
              </button>
              <button
                role="menuitem"
                aria-label="Quick note"
                onClick={() => {
                  setChooser(false)
                  setQuick(true)
                }}
              >
                <strong>Quick note</strong>
                <small>file later</small>
              </button>
            </div>
          </>
        ) : null}
        {quick ? <QuickNote onClose={() => setQuick(false)} /> : null}
        {asking ? <AskSiena pages={pages} onClose={() => setAsking(false)} /> : null}
        {colors ? <ColorTray notebook={appColored ? undefined : themeBook} pageId={pageId || undefined} onClose={() => setColors(false)} /> : null}
        {manage ? (
          <NotebookManager
            focus={manage.focus}
            onClose={() => setManage(null)}
            onAdded={(id) => {
              setSettings({ notebook: id, themeNotebook: id })
              navigate(to.notebook(id))
            }}
            onDeleted={(id) => {
              if (id === notebook) {
                const next = firstNotebookId()
                setSettings({ notebook: next, themeNotebook: next })
                navigate(to.notebook(next), { replace: true })
              }
            }}
          />
        ) : null}
      </div>
    </FrameContext.Provider>
  )
}
