import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import { useDismiss } from '../lib/dismiss'
import { coverColor } from '../lib/theme'
import { Sheet } from './Sheet'
import { Icon } from './Icon'
import { notebookOf, useNotebooks } from '../lib/notebooks'
import { QUICK_NOTES_BOOK, QUICK_NOTES_NOTEBOOK } from '../lib/model'
import {
  readQuickNote,
  saveQuickNote,
  closeQuickNote,
  type QuickDraft,
} from '../lib/quick-note'
export function QuickNote({ onClose }: { onClose: () => void }) {
  const [draft, setDraft] = useState<QuickDraft | null>(null),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false),
    [pickerOpen, setPickerOpen] = useState(false)
  const pickerId = useId(),
    pickerButton = useRef<HTMLButtonElement>(null),
    pickerList = useRef<HTMLDivElement>(null),
    books = useNotebooks(),
    quickBook = notebookOf(QUICK_NOTES_NOTEBOOK) ?? QUICK_NOTES_BOOK,
    destinations = [quickBook, ...books.filter((b) => b.id !== QUICK_NOTES_NOTEBOOK)],
    pending = useRef(Promise.resolve()),
    closing = useRef(false),
    input = useRef<HTMLTextAreaElement>(null)
  useEffect(() => {
    let active = true
    void readQuickNote()
      .then((d) => {
        if (active) setDraft(d)
      })
      .catch((e) => setError(String(e)))
    return () => {
      active = false
    }
  }, [])
  useEffect(() => {
    if (draft) input.current?.focus()
  }, [Boolean(draft)])
  const focusChoices = () => [...(pickerList.current?.querySelectorAll<HTMLButtonElement>('button') ?? [])]
  useEffect(() => {
    if (!pickerOpen) return
    const choices = focusChoices()
    const selected = choices.find((choice) => choice.getAttribute('aria-checked') === 'true')
    const target = selected ?? choices[0]
    target?.focus()
  }, [pickerOpen])
  function hidePicker(restoreFocus = false) {
    setPickerOpen(false)
    if (restoreFocus) pickerButton.current?.focus()
  }
  useDismiss(pickerOpen, () => hidePicker(true))
  function movePickerFocus(e: KeyboardEvent<HTMLDivElement>) {
    const keys = ['ArrowDown', 'ArrowUp', 'Home', 'End']
    if (!keys.includes(e.key)) return
    const choices = focusChoices()
    if (!choices.length) return
    const at = choices.indexOf(document.activeElement as HTMLButtonElement)
    const next = e.key === 'Home' ? 0 : e.key === 'End' ? choices.length - 1 :
      (at + (e.key === 'ArrowDown' ? 1 : -1) + choices.length) % choices.length
    e.preventDefault()
    choices[next].focus()
  }
  function change(next: QuickDraft) {
    setDraft(next)
    pending.current = pending.current.catch(() => {}).then(() => saveQuickNote(next))
    void pending.current.catch(() =>
      setError('Your draft could not be saved. Keep this window open and try again.'),
    )
  }
  async function close() {
    if (closing.current) return
    if (!draft) {
      onClose()
      return
    }
    closing.current = true
    setBusy(true)
    setError('')
    try {
      await pending.current.catch(() => {})
      await closeQuickNote(draft)
      onClose()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save this note.')
      closing.current = false
      setBusy(false)
    }
  }
  const chosen = draft?.notebook
    ? destinations.find((book) => book.id === draft.notebook)
    : quickBook
  return (
    <Sheet onClose={() => void close()}>
      <section className="quick-note-dialog" aria-labelledby="quick-note-title">
        <header>
          <h2 id="quick-note-title">Quick note</h2>
          {/* Closing files the note — in the chosen notebook, or in Quick
              Notes — so the mark is ✓, not ×. */}
          <button
            className="icon-control quick-note-done"
            aria-label="Done"
            title="Done"
            disabled={busy}
            onClick={() => void close()}
          >
            <Icon name="done" />
          </button>
        </header>
        {draft ? (
          <>
            <div className="quick-note-picker" onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) hidePicker()
            }}>
              <button
                ref={pickerButton}
                className="quick-note-destination"
                type="button"
                aria-label={`Choose notebook: ${chosen?.name ?? 'Unavailable notebook'}`}
                aria-haspopup="menu"
                aria-expanded={pickerOpen}
                aria-controls={pickerOpen ? pickerId : undefined}
                disabled={busy}
                onClick={() => setPickerOpen(!pickerOpen)}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                    e.preventDefault()
                    setPickerOpen(true)
                  }
                }}
              >
                <span className="quick-note-picker-dot" style={{ '--dot': coverColor(chosen?.color) } as CSSProperties} aria-hidden="true" />
                <span>{chosen?.name ?? 'Unavailable notebook'}</span>
              </button>
              {pickerOpen && <div id={pickerId} ref={pickerList} className="quick-note-choices" role="menu" aria-label="Notebooks for Quick Note" onKeyDown={movePickerFocus}>
                {destinations.map((book) => {
                  const notebook = book.id === QUICK_NOTES_NOTEBOOK ? '' : book.id
                  const selected = draft.notebook === notebook
                  return <button
                    type="button" role="menuitemradio" aria-checked={selected} tabIndex={-1}
                    key={book.id}
                    onClick={() => {
                      if (!selected) change({ ...draft, notebook })
                      hidePicker(true)
                    }}
                  >
                    <span className="quick-note-picker-dot" style={{ '--dot': coverColor(book.color) } as CSSProperties} aria-hidden="true" />
                    <span>{book.name}</span>
                  </button>
                })}
              </div>}
            </div>
            <textarea
              ref={input}
              aria-label="Quick note"
              placeholder="A thought to keep"
              value={draft.body}
              disabled={busy}
              onChange={(e) => change({ ...draft, body: e.target.value })}
            />
          </>
        ) : (
          <p>Opening your note…</p>
        )}
        {error ? <p role="alert">{error}</p> : null}
      </section>
    </Sheet>
  )
}
