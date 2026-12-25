import { Fragment, type ReactNode } from 'react'
import { assessments } from '../../content/course.ts'
import { topics } from '../../content/index.ts'
import { topicInfo } from '../lib/content.ts'
import { daysUntil, nextAssessment, topicProgress } from '../lib/progress.ts'
import { dueNow, notebook } from '../lib/review.ts'
import { useStore } from '../lib/store.ts'

const icon = (path: string) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={path} /></svg>

const TABS = [
  { path: '', label: 'Today', icon: icon('M4 6h16v14H4zM4 10.5h16M8.5 3v5M15.5 3v5') },
  { path: 'topics', label: 'Topics', icon: icon('M7 3h10v6H7zM3 15h7v6H3zM14 15h7v6h-7zM12 9v3M6.5 15v-3h11v3') },
  { path: 'review', label: 'Mistakes', icon: icon('M4.5 12a7.5 7.5 0 1 0 2.4-5.5M4 4v4.5h4.5') },
  { path: 'exam', label: 'Exam', icon: icon('M12 21a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15zM12 9.5v4l2.5 1.5M9.5 3h5') },
  { path: 'project', label: 'Project', icon: icon('M4 20V6h6l2 3h8v11zM8.5 14.5l2.2 2.2 4.3-4.3') },
  { path: 'settings', label: 'Settings', icon: icon('M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4') },
]

/** Bottom tabs on a phone. On a wide screen the same links become a side bar that also lists the topics. */
export function Tabs({ route, focused }: { route: string[]; focused: boolean }) {
  const { attempts } = useStore()
  const now = Date.now()
  const due = dueNow(notebook(attempts), now).length
  const next = nextAssessment(assessments, now)
  const current = ['t', 'diagrams'].includes(route[0]) ? 'topics' : route[0] ?? ''
  return (
    <nav className={`dock tabs ${focused ? 'focused' : ''}`} aria-label="Main">
      <p className="brand">CS102</p>
      {TABS.map((t) => (
        <Fragment key={t.path}>
          <a href={`#/${t.path}`} className={t.path === 'project' ? 'wide-only' : undefined} aria-current={t.path === current ? 'page' : undefined}>
            {t.icon}<span>{t.label}</span>{t.path === 'review' && due > 0 && <b className="badge" aria-label={`${due} to review`}>{due}</b>}
          </a>
          {t.path === 'topics' && (
            <ul>
              {topics.map((topic) => {
                const percent = Math.round(topicProgress(topic, attempts).mastery * 100)
                return <li key={topic.id}><a href={`#/t/${topic.id}`} aria-current={route[0] === 't' && route[1] === topic.id ? 'true' : undefined}>{topicInfo(topic.id).title}<span className="track" role="img" aria-label={`${percent}%`}><span style={{ width: `${percent}%` }} /></span></a></li>
              })}
            </ul>
          )}
        </Fragment>
      ))}
      {next && <p className="soon-side"><b>{daysUntil(next.start, now)}</b> days until {next.title}</p>}
    </nav>
  )
}

const ARROW = <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>

/** Replaces the way back and the way forward when an item is opened from the mistakes notebook. */
export interface Flow { back: string; label: string; next: () => void; draft?: string }

/** The last button of an item: on to the next one, or back to the notebook. */
export const Onward = ({ flow, href, label }: { flow?: Flow; href: string; label: string }) => (flow
  ? <button type="button" className="primary" onClick={flow.next}>{flow.label}</button>
  : <a className="primary" href={`#/${href}`}>{label}</a>)

/** What the page behind a back button is called. */
export function placeName(path = '') {
  const [section, id, inside] = path.split('/')
  if (section === 't' && !inside) return topicInfo(id).title
  return { review: 'Mistakes', exam: 'Exam mode' }[section] ?? 'Back'
}

interface DockProps { back?: string; onBack?: () => void; backLabel?: string; children?: ReactNode }

/** On a phone a bar at the bottom, with the main action under the thumb. On a wide screen a tool bar at the top. */
export function Dock({ back, onBack, backLabel, children }: DockProps) {
  const label = backLabel ?? placeName(back)
  const inside = <>{ARROW}<span>{label}</span></>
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
