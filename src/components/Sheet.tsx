import { type ReactNode } from 'react'
import { useDismiss } from '../lib/dismiss'

export function Sheet({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  useDismiss(true, onClose)

  return (
    <div className="scrim" onMouseDown={onClose} role="presentation">
      <div className="sheet" onMouseDown={(e) => e.stopPropagation()} role="dialog">
        {children}
      </div>
    </div>
  )
}

export function SheetItem({
  label,
  state,
  danger,
  onClick,
}: {
  label: string
  state?: string
  danger?: boolean
  onClick: () => void
}) {
  return (
    <button className={`sheet-item${danger ? ' danger' : ''}`} aria-label={label} aria-description={state} onClick={onClick}>
      <span className="grow">{label}</span>
      {state ? <span className="state">{state}</span> : null}
    </button>
  )
}
