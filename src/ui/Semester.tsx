import type { CSSProperties } from 'react'
import { assessments } from '../../content/course.ts'
import { daysUntil, nextAssessment } from '../lib/progress.ts'

const DAY = 86_400_000
const at = (iso: string) => Date.parse(iso)
const FIRST = at(assessments[0].start) - 21 * DAY
const LAST = at(assessments.at(-1)!.start)
const place = (t: number) => Math.min(100, Math.max(0, ((t - FIRST) / (LAST - FIRST)) * 100))
const months = Array.from({ length: 5 }, (_, i) => Date.UTC(2027, i, 1)).filter((t) => t < LAST - 6 * DAY)
const format = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Riyadh', ...options })

/** Every assessment on the days of the semester. The height of a bar is its share of the grade. */
export function Semester({ now }: { now: number }) {
  const next = nextAssessment(assessments, now)
  return (
    <figure className="semester">
      <ol>
        {assessments.map((a) => (
          <li key={a.id} className={daysUntil(a.start, now) < 0 ? 'past' : a === next ? 'next' : ''} style={{ left: `${place(at(a.start))}%`, '--h': a.weight } as CSSProperties}>
            <span><b>{a.title}</b><br />{format({ weekday: 'short', day: 'numeric', month: 'short' }).format(at(a.start))}</span>
            <i>{a.weight}%</i>
          </li>
        ))}
      </ol>
      <div className="axis" aria-hidden="true">
        {months.filter((t) => Math.abs(place(t) - place(now)) > 9).map((t) => <span key={t} style={{ left: `${place(t)}%` }}>{format({ month: 'long' }).format(t)}</span>)}
        <b style={{ left: `${place(now)}%` }}>Today</b>
      </div>
    </figure>
  )
}
