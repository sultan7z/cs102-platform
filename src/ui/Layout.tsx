import { Fragment, type ReactNode } from 'react'
import { topics } from '../../content/index.ts'
import { topicInfo } from '../lib/content.ts'
import { topicProgress } from '../lib/progress.ts'
import { dueNow, notebook } from '../lib/review.ts'
import { useStore } from '../lib/store.ts'
import { Icon } from './Kind.tsx'

const TABS = [
  { path: '', label: 'Today', icon: 'today' },
  { path: 'topics', label: 'Topics', icon: 'topics' },
  { path: 'review', label: 'Mistakes', icon: 'mistakes' },
  { path: 'exam', label: 'Exam', icon: 'exam' },
  { path: 'settings', label: 'Settings', icon: 'settings' },
] as const

/** Bottom tabs on a phone. On a wide screen the same links become a side bar that also lists the topics. */
export function Tabs({ route, focused }: { route: string[]; focused: boolean }) {
  const { attempts } = useStore()
  const due = dueNow(notebook(attempts), Date.now()).length
  const current = ['t', 'diagrams'].includes(route[0]) ? 'topics' : route[0] === 'project' ? '' : route[0] ?? ''
  return (
    <nav className={`dock tabs ${focused ? 'focused' : ''}`} aria-label="Main">
      <p className="brand">CS102</p>
      {TABS.map((t) => (
        <Fragment key={t.path}>
          <a href={`#/${t.path}`} aria-current={t.path === current ? 'page' : undefined}><Icon name={t.icon} /><span>{t.label}</span>{t.path === 'review' && due > 0 && <b className="badge" aria-label={`${due} to review`}>{due}</b>}</a>
          {t.path === 'topics' && (
            <ul>
              {topics.map((topic) => <li key={topic.id}><a href={`#/t/${topic.id}`} aria-current={route[0] === 't' && route[1] === topic.id ? 'true' : undefined}>{topicInfo(topic.id).title}<span>{Math.round(topicProgress(topic, attempts).mastery * 100)}%</span></a></li>)}
            </ul>
          )}
        </Fragment>
      ))}
    </nav>
  )
}

/** Replaces the way back and the way forward when an item is opened from the mistakes notebook. */
export interface Flow { back: string; label: string; next: () => void; draft?: string }

/** The last button of an item: on to the next one, or back to the notebook. */
export const Onward = ({ flow, href, label, quiet }: { flow?: Flow; href: string; label: string; quiet?: boolean }) => (flow
  ? <button type="button" className={quiet ? 'secondary' : 'primary'} onClick={flow.next}>{flow.label}</button>
  : <a className={quiet ? 'secondary' : 'primary'} href={`#/${href}`}>{label}</a>)

interface DockProps { back?: string; onBack?: () => void; backLabel?: string; children?: ReactNode }

/** Bottom bar for focused screens: back on the left, the main action under the thumb. */
export function Dock({ back, onBack, backLabel = 'Back', children }: DockProps) {
  const inside = <><Icon name="back" /><span>{backLabel}</span></>
  return (
    <div className="dock actions">
      {onBack
        ? <button type="button" className="back" onClick={onBack}>{inside}</button>
        : <a className="back" href={`#/${back}`}>{inside}</a>}
      {children}
    </div>
  )
}

export const LEVELS = { easy: 'Easy', medium: 'Medium', exam: 'Exam level' }
