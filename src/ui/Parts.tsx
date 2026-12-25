import { useT } from '../lib/i18n.tsx'
import { PART_NAMES } from '../lib/links.ts'
import type { Part } from '../lib/progress.ts'

/** Five short bars, one for each kind of work. They show at once when somebody only reads and never writes code. */
export function Parts({ parts, labels }: { parts: Part[]; labels?: boolean }) {
  const t = useT()
  const text = parts.map((p) => `${t(PART_NAMES[p.kind])} ${p.done}/${p.total}`).join(t.comma)
  if (!labels) {
    return <span className="parts" role="img" aria-label={text} title={text}>{parts.map((p) => <i key={p.kind}><i style={{ width: `${(p.done / p.total) * 100}%` }} /></i>)}</span>
  }
  return (
    <ul className="parts labelled">
      {parts.map((p) => (
        <li key={p.kind} className={p.done === p.total ? 'full' : ''}>
          <i><i style={{ width: `${(p.done / p.total) * 100}%` }} /></i>
          <span>{t(PART_NAMES[p.kind])}</span>
          <b>{p.done}/{p.total}</b>
        </li>
      ))}
    </ul>
  )
}
