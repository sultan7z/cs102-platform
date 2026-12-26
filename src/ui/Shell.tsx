import { outline } from '../../content/course.ts'
import { useState } from 'react'
import { topicInfo } from '../lib/content.ts'
import { useT } from '../lib/i18n.tsx'
import { useLearning } from '../lib/learn.ts'
import { PART_NAMES } from '../lib/links.ts'
import { useMedia } from '../lib/media.ts'
import { saveSettings, useStore, type Kind } from '../lib/store.ts'
import { Icon, type IconName } from './Icon.tsx'
import { Search } from './Search.tsx'

const PAGES: { path: string; label: string; icon: IconName }[] = [
  { path: '', label: 'Today', icon: 'today' },
  { path: 'topics', label: 'Path', icon: 'path' },
  { path: 'review', label: 'Mistakes', icon: 'mistakes' },
  { path: 'exam', label: 'Exams', icon: 'exam' },
  { path: 'settings', label: 'Settings', icon: 'settings' },
]
const TOOLS: typeof PAGES = [
  { path: 'skills', label: 'Skills', icon: 'skills' },
  { path: 'study', label: 'Study session', icon: 'study' },
  { path: 'visualizer', label: 'Visualizer', icon: 'memory' },
  { path: 'project', label: 'Course project', icon: 'project' },
  { path: 'diagrams', label: 'Class diagrams', icon: 'diagram' },
]

const useDue = () => useLearning().queue.today.length

const Due = ({ n }: { n: number }) => {
  const t = useT()
  return n > 0 ? <b className="badge" aria-label={t('{n} to review', { n })}>{n}</b> : null
}

export function SideBar({ route }: { route: string[] }) {
  const t = useT()
  const { settings } = useStore()
  const { mastery } = useLearning()
  const due = useDue()
  const section = route[0] ?? ''
  const rail = settings.rail
  const link = ({ path, label, icon }: (typeof PAGES)[number]) => (
    <a key={path} href={`#/${path}`} title={rail ? t(label) : undefined} aria-current={path === section ? 'page' : undefined}>
      <Icon name={icon} /><span>{t(label)}</span>{path === 'review' && <Due n={due} />}
    </a>
  )
  return (
    <nav className="side" aria-label={t('Main')}>
      <a className="brand" href="#/" aria-label={t('JavaLab, go to Today')}><Mark /><span>JavaLab</span></a>
      <div className="side-links">{PAGES.map(link)}</div>
      <div className="side-topics">
        <h2>{t('Topics')}</h2>
        <ol>
          {outline.map((info, i) => {
            const state = mastery.topics.get(info.id)
            if (!state) return null
            const percent = Math.round(state.completion * 100)
            const current = section === 't' && route[1] === info.id
            return (
              <li key={info.id}>
                <a href={`#/t/${info.id}`} title={rail ? info.title : undefined} aria-current={current ? 'true' : undefined}>
                  <i aria-hidden="true">{i + 1}</i><span lang="en" dir="ltr">{info.title}</span><small aria-label={t('Finished {n}', { n: `${percent}%` })}>{percent > 0 && `${percent}%`}</small>
                </a>
              </li>
            )
          })}
        </ol>
      </div>
      <div className="side-links">{TOOLS.map(link)}</div>
      <button type="button" className="rail-switch" aria-pressed={!!rail} title={rail ? t('Show the side bar') : undefined} onClick={() => saveSettings({ rail: rail ? undefined : true })}>
        <Icon name="rail" /><span>{rail ? t('Show the side bar') : t('Make the side bar small')}</span>
      </button>
    </nav>
  )
}

export function Tabs({ route }: { route: string[] }) {
  const t = useT()
  const due = useDue()
  const section = ['t', 'diagrams', 'visualizer'].includes(route[0]) ? 'topics' : ['project', 'skills', 'study'].includes(route[0]) ? '' : route[0] ?? ''
  return (
    <nav className="dock tabs" aria-label={t('Main')}>
      {PAGES.map(({ path, label, icon }) => (
        <a key={path} href={`#/${path}`} aria-current={path === section ? 'page' : undefined}><Icon name={icon} /><span>{t(label)}</span>{path === 'review' && <Due n={due} />}</a>
      ))}
    </nav>
  )
}

/** Where you are, as links back to each level. The page itself has the last title. */
function Trail({ route }: { route: string[] }) {
  const t = useT()
  const [section = '', id, view] = route
  const page = [...PAGES, ...TOOLS].find((p) => p.path === (section === 't' ? 'topics' : section))
  if (!page || !id) return <p className="trail" />
  const topic = section === 't' ? topicInfo(id) : undefined
  const part = view === 'guide' || view === 'play' ? undefined : view as Kind | undefined
  return (
    <nav className="trail" aria-label={t('Where you are')}>
      <a href={`#/${page.path}`}>{t(page.label)}</a>
      {topic && (view ? <a href={`#/t/${id}`} lang="en"><bdi>{topic.title}</bdi></a> : <span aria-current="page" lang="en"><bdi>{topic.title}</bdi></span>)}
      {part && PART_NAMES[part] && <span aria-current="page">{t(PART_NAMES[part])}</span>}
    </nav>
  )
}

/** The mark: a program with the pointer at the line that runs next. */
const Mark = () => (
  <svg className="mark" viewBox="0 0 32 32" aria-hidden="true">
    <path className="mark-line" d="M13 8h14M13 24h9" />
    <path className="mark-now" d="M3 13.500h9V9.500L20 16l-8 6.500v-4H3z" />
  </svg>
)

export function TopBar({ route }: { route: string[] }) {
  const t = useT()
  const { settings } = useStore()
  const [searching, setSearching] = useState(false)
  const systemDark = useMedia('(prefers-color-scheme: dark)')
  const dark = settings.theme === 'dark' || (settings.theme !== 'light' && systemDark)
  const other = t.lang === 'ar' ? 'en' : 'ar'
  return (
    <div className="top">
      <a className="brand" href="#/" aria-label={t('JavaLab, go to Today')}><Mark /><span>JavaLab</span></a>
      <Trail route={route} />
      <button type="button" className="find" onClick={() => setSearching(true)}><Icon name="search" /><span>{t('Search topics and exercises')}</span><kbd>Ctrl K</kbd></button>
      <button type="button" className="tool" lang={other} onClick={() => saveSettings(other === 'ar' ? { ui: 'ar', language: 'ar' } : { ui: 'en' })}>{other === 'ar' ? 'العربية' : 'English'}</button>
      <button type="button" className="tool" aria-label={dark ? t('Use the light theme') : t('Use the dark theme')} title={dark ? t('Use the light theme') : t('Use the dark theme')} onClick={() => saveSettings({ theme: dark ? 'light' : 'dark' })}><Icon name={dark ? 'sun' : 'moon'} /></button>
      <Search open={searching} onOpen={setSearching} />
    </div>
  )
}
