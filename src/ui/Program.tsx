import type { ReactNode } from 'react'
import { useT } from '../lib/i18n.tsx'
import { Breakpoint, Pointer } from './Icon.tsx'

/**
 * The course drawn like a program in a debugger. Topics are numbered lines, assessments are breakpoints,
 * and the pointer stands at the line that comes next.
 */
export const Program = ({ children, label }: { children: ReactNode; label: string }) => <ol className="program" aria-label={label}>{children}</ol>

interface LineProps { number?: number; current?: boolean; stop?: boolean; past?: boolean; selected?: boolean; children: ReactNode }

export function Line({ number, current, stop, past, selected, children }: LineProps) {
  const t = useT()
  return (
    <li className={`row${current ? ' now' : ''}${stop ? ' stop' : ''}${past ? ' past' : ''}${selected ? ' selected' : ''}`} aria-current={current ? 'step' : undefined}>
      <span className="gutter">
        {current && <Pointer />}
        {stop ? <Breakpoint /> : number !== undefined && <i aria-hidden="true">{number}</i>}
        {current && <span className="sr">{t('You are here')}</span>}
      </span>
      <div className="row-body">{children}</div>
    </li>
  )
}
