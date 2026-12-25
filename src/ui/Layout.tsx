import { useEffect, useRef, useState, type ReactNode } from 'react'
import { topicInfo } from '../lib/content.ts'
import type { Topic } from '../../content/types.ts'
import { dueNow, notebook } from '../lib/review.ts'
import { stepAfter, stepProgress, stepsOf, type Progress, type Step } from '../lib/steps.ts'
import { saveSettings, useStore } from '../lib/store.ts'
import { LanguageChoice } from './Explain.tsx'

const icon = (path: string) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={path} /></svg>

const PAGES = [
  { path: '', label: 'Course', icon: icon('M4 5h16M4 12h16M4 19h10') },
  { path: 'review', label: 'Mistakes', icon: icon('M4.5 12a7.5 7.5 0 1 0 2.4-5.5M4 4v4.5h4.5') },
  { path: 'exam', label: 'Exams', icon: icon('M12 21a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15zM12 9.5v4l2.5 1.5M9.5 3h5') },
  { path: 'project', label: 'Project', icon: icon('M4 20V6h6l2 3h8v11z') },
  { path: 'settings', label: 'Settings', icon: icon('M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4') },
]

function useDark() {
  const { settings: { theme } } = useStore()
  const system = matchMedia('(prefers-color-scheme: dark)').matches
  return theme === 'auto' ? system : theme === 'dark'
}

/** A bar at the top on a computer. On a phone the same links are tabs at the bottom. */
export function Navigation({ route, focused }: { route: string[]; focused: boolean }) {
  const { attempts } = useStore()
  const dark = useDark()
  const due = dueNow(notebook(attempts), Date.now()).length
  const current = PAGES.some((p) => p.path === route[0]) ? route[0] : ''
  return (
    <div className={focused ? 'site focused' : 'site'}>
      <a className="brand" href="#/">CS102</a>
      <nav aria-label="Main">
        {PAGES.map((p) => (
          <a key={p.path} href={`#/${p.path}`} aria-current={p.path === current ? 'page' : undefined}>
            {p.icon}<span>{p.label}</span>{p.path === 'review' && due > 0 && <b aria-label={`${due} to review`}>{due}</b>}
          </a>
        ))}
      </nav>
      <div className="tools">
        <button type="button" onClick={() => saveSettings({ theme: dark ? 'light' : 'dark' })}>{dark ? 'Light' : 'Dark'}</button>
        <LanguageChoice />
      </div>
    </div>
  )
}

export const Mark = ({ done, total, wrong }: Progress) => {
  if (done === total) return <span className="mark right" role="img" aria-label="Done">✓</span>
  if (total === 1 && wrong) return <span className="mark wrong" role="img" aria-label="Try again">✗</span>
  return <span className="mark" role="img" aria-label={done || wrong ? 'Started' : 'Not started'}>{done || wrong ? '–' : ''}</span>
}

export const grouped = (steps: Step[]) => [...new Set(steps.map((s) => s.group))].map((group) => ({ group, steps: steps.filter((s) => s.group === group) }))

/** The parts of the open lesson. Follows the page while it scrolls. */
function LessonParts() {
  const [parts, setParts] = useState<HTMLElement[]>([])
  const [at, setAt] = useState(0)
  useEffect(() => {
    const found = [...document.querySelectorAll<HTMLElement>('main > section')]
    setParts(found)
    const follow = () => setAt(Math.max(0, found.findLastIndex((s) => s.getBoundingClientRect().top < 140)))
    follow()
    addEventListener('scroll', follow, { passive: true })
    return () => removeEventListener('scroll', follow)
  }, [])
  return (
    <ol>
      {parts.map((part, i) => <li key={i}><button type="button" aria-current={i === at ? 'true' : undefined} onClick={() => part.scrollIntoView({ behavior: 'smooth' })}>{part.querySelector('h2')?.textContent}</button></li>)}
    </ol>
  )
}

/** Every step of the open topic, beside the step itself. Only on a computer. */
export function TopicList({ topic, path }: { topic: Topic; path: string }) {
  const { attempts } = useStore()
  const progress = stepProgress(topic, attempts)
  const current = useRef<HTMLAnchorElement>(null)
  useEffect(() => { void current.current?.scrollIntoView({ block: 'nearest' }) }, [path])
  return (
    <nav className="topic-list" aria-label="Steps of this topic">
      <a className="up" href={`#/t/${topic.id}`}>{topicInfo(topic.id).title}</a>
      {grouped(stepsOf(topic)).map(({ group, steps }) => (
        <section key={group}>
          <h2>{group}</h2>
          <ul>
            {steps.map((s) => {
              const open = path === s.path || path.startsWith(`${s.path}/`)
              return (
                <li key={s.path}>
                  <a ref={open ? current : undefined} href={`#/${s.path}`} aria-current={open ? 'page' : undefined}><Mark {...progress(s)} />{s.title}</a>
                  {open && s.title === 'Lesson' && <LessonParts />}
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </nav>
  )
}

const ARROW = icon('M15 5l-7 7 7 7')

/** Replaces the way back and the way forward when an item is opened from the mistakes notebook. */
export interface Flow { back: string; label: string; next: () => void; draft?: string }

/** The button at the end of a step: on to the next step, or to the next mistake. */
export function Onward({ flow, topic, path }: { flow?: Flow; topic: Topic; path: string }) {
  const next = stepAfter(topic, path)
  if (flow) return <button type="button" className="primary" onClick={flow.next}>{flow.label}</button>
  return next ? <a className="primary next" href={`#/${next.path}`}>Next<span>{next.title}</span></a> : <a className="primary" href="#/">Back to the course</a>
}

/** What the page behind a back button is called. */
export function placeName(path = '') {
  const [section, id, inside] = path.split('/')
  if (section === 't' && !inside) return topicInfo(id).title
  return { review: 'Mistakes', exam: 'Exams' }[section] ?? 'Back'
}

interface DockProps { back?: string; onBack?: () => void; backLabel?: string; children?: ReactNode }

/** Bar at the bottom of a step: back on the left, the main action on the right. */
export function Dock({ back, onBack, backLabel = placeName(back), children }: DockProps) {
  const inside = <>{ARROW}<span>{backLabel}</span></>
  return (
    <div className="dock">
      <div>
        {onBack
          ? <button type="button" className="back" onClick={onBack}>{inside}</button>
          : <a className="back" href={`#/${back}`}>{inside}</a>}
        {children}
      </div>
    </div>
  )
}

export const LEVELS = { easy: 'Easy', medium: 'Medium', exam: 'Exam level' }
