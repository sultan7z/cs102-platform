import type { ReactNode } from 'react'
import { useT } from '../lib/i18n.tsx'
import { Icon } from './Icon.tsx'

/** Replaces the way back and the way forward when an item is opened from the mistakes notebook or in a study session. */
export interface Flow {
  back: string
  label: string
  next: () => void
  draft?: string
  /** Said on every answer that is given on this way. */
  from?: { review?: true; session?: string }
}

/** The last button of an item: on to the next one, or back to the notebook. */
export const Onward = ({ flow, href, label }: { flow?: Flow; href: string; label: string }) => (flow
  ? <button type="button" className="primary" onClick={flow.next}>{flow.label}</button>
  : <a className="primary" href={`#/${href}`}>{label}</a>)

interface DockProps { back?: string; onBack?: () => void; backLabel?: string; children?: ReactNode }

/** Bottom bar for focused screens: back first, the main action under the thumb. */
export function Dock({ back, onBack, backLabel, children }: DockProps) {
  const t = useT()
  const name = backLabel ?? t('Back')
  return (
    <div className="dock actions">
      {onBack
        ? <button type="button" className="back" aria-label={name} title={name} onClick={onBack}><Icon name="back" /></button>
        : <a className="back" href={`#/${back}`} aria-label={name} title={name}><Icon name="back" /></a>}
      {children}
    </div>
  )
}

/** English course material keeps its direction inside the Arabic interface. */
export const English = ({ children, className }: { children: ReactNode; className?: string }) => <div className={className} dir="ltr" lang="en">{children}</div>

interface HeadProps { title: string; note?: string; at?: number; total?: number }

/** Title of one exercise, with its place among the others of its kind. */
export const ItemHead = ({ title, note, at, total }: HeadProps) => {
  const t = useT()
  return (
    <header className="small">
      <h1 dir="ltr" lang="en">{title}</h1>
      <p>{note}{at !== undefined && total !== undefined && <span className="place">{t('{at} of {total}', { at, total })}</span>}</p>
    </header>
  )
}
