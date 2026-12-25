import type { ReactNode } from 'react'

const TABS = [
  { path: '', label: 'Today' },
  { path: 'topics', label: 'Topics' },
  { path: 'settings', label: 'Settings' },
]

export const Tabs = ({ current }: { current: string }) => (
  <nav className="dock tabs" aria-label="Main">
    {TABS.map((t) => <a key={t.path} href={`#/${t.path}`} aria-current={t.path === current ? 'page' : undefined}>{t.label}</a>)}
  </nav>
)

/** Bottom bar for focused screens: back on the left, the main action under the thumb. */
export const Dock = ({ back, children }: { back: string; children?: ReactNode }) => (
  <div className="dock actions">
    <a className="back" href={`#/${back}`} aria-label="Back">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
    </a>
    {children}
  </div>
)

export const LEVELS = { easy: 'Easy', medium: 'Medium', exam: 'Exam level' }
