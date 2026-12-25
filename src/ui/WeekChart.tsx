import { useT } from '../lib/i18n.tsx'
import { timeOf, type Day } from '../lib/stats.ts'

/** Exercises of the last seven days. Each column has its number on top, so nothing depends on colour or on hovering. */
export function WeekChart({ days }: { days: Day[] }) {
  const t = useT()
  const top = Math.max(5, ...days.map((d) => d.right + d.missed))
  return (
    <figure className="week">
      <ol>
        {days.map(({ day, right, missed }, i) => {
          const label = `${t.date(timeOf(day), { weekday: 'long', day: 'numeric', month: 'long' })}: ${t('{right} right, {missed} to practise again', { right, missed })}`
          return (
            <li key={day} tabIndex={0} aria-label={label} className={i === days.length - 1 ? 'today' : ''}>
              <span className="tip" aria-hidden="true">{t('{right} right, {missed} to practise again', { right, missed })}</span>
              <span className="column" aria-hidden="true">
                <b>{right + missed || ''}</b>
                {missed > 0 && <i className="missed" style={{ height: `${(missed / top) * 100}%` }} />}
                {right > 0 && <i className="right" style={{ height: `${(right / top) * 100}%` }} />}
              </span>
              <span aria-hidden="true">{t.date(timeOf(day), { weekday: 'short' })}</span>
            </li>
          )
        })}
      </ol>
      <figcaption><span className="key right">{t('Right')}</span><span className="key missed">{t('To practise again')}</span></figcaption>
    </figure>
  )
}
