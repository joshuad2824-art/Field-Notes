import { forwardRef } from 'react'
import { navigate, to } from '../lib/router'
import { Icon } from './Icon'
import { NotebookSwitcher } from './NotebookSwitcher'
import { ST_JOHN_NOTEBOOK } from '../lib/notebook-desk'

export const RouteLink = forwardRef<HTMLAnchorElement, React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }>(function RouteLink({ href, children, onClick, ...props }, ref) {
  return <a {...props} ref={ref} href={href} onClick={event => {
    onClick?.(event)
    if (event.defaultPrevented) return
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault(); navigate(href)
  }}>{children}</a>
})

/* The notebook's name is the switcher here as on every notebook, so a desk
   is never a room you cannot leave for another notebook. St. John also
   has a direct link to the full list, distinct from switching notebooks. */
export function DeskHeader({ title, notebook, showPages }: { title: string; notebook: string; showPages?: boolean }) {
  return (
    <header className="redesign-desk-header">
      <h1 id="desk-heading" tabIndex={-1} className={notebook===ST_JOHN_NOTEBOOK?'room-heading':undefined}>
        <NotebookSwitcher notebook={notebook}>{title}</NotebookSwitcher>
      </h1>
      {showPages ? (
        <RouteLink className="work-open-notebook" href={to.notebookPages(notebook)} aria-label="Open notebook" title="Open notebook">
          <Icon name="notebook" />
        </RouteLink>
      ) : null}
    </header>
  )
}
