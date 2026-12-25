import type { Part } from '../lib/progress.ts'
import { WEIGHTS } from '../lib/progress.ts'

/** What a colour stands for. The quiz of a topic checks its lesson, so it shares the lesson's colour. */
export type Look = 'lesson' | 'trace' | 'bug' | 'problem' | 'exam'
export const lookOf = (kind: Part['kind']): Look => (kind === 'question' ? 'lesson' : kind)

export const NAMES: Record<Look, string> = { lesson: 'Lesson', trace: 'Tracing', bug: 'Find the bug', problem: 'Write code', exam: 'Exam' }

const PATHS = {
  lesson: 'M12 6.6C10 5 7 4.4 3.5 4.9v13.6c3.5-.5 6.5.1 8.5 1.7 2-1.6 5-2.2 8.5-1.7V4.9C17 4.4 14 5 12 6.6zM12 6.6v13.6',
  quiz: 'M3.5 6.8l2 2L9 5.2M13 7h7.5M3.5 16.3l2 2L9 14.7M13 16.5h7.5',
  trace: 'M11 5h9.5M11 12h9.5M11 19h6M3.5 8.5v7l4-3.5z',
  bug: 'M8.7 7.8a3.3 3.3 0 0 1 6.6 0M7 11.3A3.5 3.5 0 0 1 10.5 7.8h3a3.5 3.5 0 0 1 3.5 3.5v3.9a5 5 0 0 1-10 0zM12 11.5v8.7M3 13.2h4M17 13.2h4M4 7.2l3.3 2.3M20 7.2l-3.3 2.3M4.3 19.8l3.2-2.2M19.7 19.8l-3.2-2.2',
  problem: 'M9 4H8a2.8 2.8 0 0 0-2.8 2.8v2.7A2.5 2.5 0 0 1 3 12a2.5 2.5 0 0 1 2.2 2.5v2.7A2.8 2.8 0 0 0 8 20h1M15 4h1a2.8 2.8 0 0 1 2.8 2.8v2.7A2.5 2.5 0 0 0 21 12a2.5 2.5 0 0 0-2.2 2.5v2.7A2.8 2.8 0 0 1 16 20h-1',
  exam: 'M12 21a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15zM12 9.8v3.9l2.4 1.4M9.5 3h5',
  today: 'M4.5 6h15v14h-15zM4.5 10.7h15M8.7 3.5v4M15.3 3.5v4',
  topics: 'M8 3.5h8v5H8zM3.5 15.5h7v5h-7zM13.5 15.5h7v5h-7zM12 8.5V12M7 15.5V12h10v3.5',
  mistakes: 'M4.6 12.5a7.5 7.5 0 1 0 2.2-6M4.2 3.8v4.4h4.4',
  settings: 'M3.5 7.5h8M17.5 7.5h3M3.5 16.5h3M12.5 16.5h8M14.5 4.8v5.4M9.5 13.8v5.4',
  project: 'M3.5 19.5v-14h6l2 2.6h9v11.4z',
  back: 'M15 5l-7 7 7 7',
  arrow: 'M4.5 12h14M13 6l6 6-6 6',
  check: 'M5 12.6l4.6 4.6L19 7.4',
  cross: 'M6.5 6.5l11 11M17.5 6.5l-11 11',
}

export const Icon = ({ name }: { name: keyof typeof PATHS }) => <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path pathLength={1} d={PATHS[name]} /></svg>

/** The icon of an activity on a solid block of its colour. */
export const Tile = ({ name, look }: { name: keyof typeof PATHS; look?: Look }) => <span className="tile" data-look={look}><Icon name={name} /></span>

/** "3/5" inside a ring that fills up. */
export function Ring({ done, total }: { done: number; total: number }) {
  const length = 2 * Math.PI * 20
  return (
    <span className="ring" role="img" aria-label={`${done} of ${total} done`}>
      <svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="20" />{done > 0 && <circle className="on" cx="24" cy="24" r="20" strokeDasharray={`${(length * done) / total} ${length}`} />}</svg>
      <span aria-hidden="true">{done === total ? <Icon name="check" /> : `${done}/${total}`}</span>
    </span>
  )
}

export type State = 'done' | 'tried' | ''

/** Nothing yet, tried without success, or completed. */
export const Mark = ({ state }: { state: State }) => (
  <span className={`mark ${state}`} role="img" aria-label={{ done: 'Completed', tried: 'Attempted', '': 'Not started' }[state]}>{state === 'done' && <Icon name="check" />}</span>
)

/** Progress through a topic. Each colour is as wide as its share of the topic's work. */
export function KindBar({ parts }: { parts: Part[] }) {
  const looks = ['lesson', 'trace', 'bug', 'problem'] as const
  const segments = looks.map((look) => {
    const mine = parts.filter((p) => lookOf(p.kind) === look)
    const weight = mine.reduce((sum, p) => sum + WEIGHTS[p.kind], 0)
    return { look, weight, share: weight && mine.reduce((sum, p) => sum + (WEIGHTS[p.kind] * p.done) / p.total, 0) / weight }
  }).filter((s) => s.weight)
  return (
    <span className="kind-bar" role="img" aria-label={segments.map((s) => `${NAMES[s.look]} ${Math.round(s.share * 100)}%`).join(', ')}>
      {segments.map((s) => <span key={s.look} data-look={s.look} style={{ flexGrow: s.weight }}><span style={{ width: `${s.share * 100}%` }} /></span>)}
    </span>
  )
}

export const Legend = () => (
  <ul className="legend" aria-label="What the colours mean">
    {(['lesson', 'trace', 'bug', 'problem'] as const).map((look) => <li key={look} data-look={look}>{look === 'lesson' ? 'Lesson and quiz' : NAMES[look]}</li>)}
  </ul>
)
