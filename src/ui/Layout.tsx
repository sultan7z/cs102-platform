import type { ReactNode } from 'react'

const TABS = [
  { path: '', label: 'Today' },
  { path: 'topics', label: 'Topics' },
  { path: 'exam', label: 'Exam' },
  { path: 'settings', label: 'Settings' },
]

export const Tabs = ({ current }: { current: string }) => (
  <nav className="dock tabs" aria-label="Main">
    {TABS.map((t) => <a key={t.path} href={`#/${t.path}`} aria-current={t.path === current ? 'page' : undefined}>{t.label}</a>)}
  </nav>
)

const ARROW = <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>

interface DockProps { back?: string; onBack?: () => void; backLabel?: string; children?: ReactNode }

/** Bottom bar for focused screens: back on the left, the main action under the thumb. */
export const Dock = ({ back, onBack, backLabel = 'Back', children }: DockProps) => (
  <div className="dock actions">
    {onBack
      ? <button type="button" className="back" aria-label={backLabel} onClick={onBack}>{ARROW}</button>
      : <a className="back" href={`#/${back}`} aria-label={backLabel}>{ARROW}</a>}
    {children}
  </div>
)

export const LEVELS = { easy: 'Easy', medium: 'Medium', exam: 'Exam level' }
