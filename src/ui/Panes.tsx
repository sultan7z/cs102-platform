import { useRef, type ReactNode } from 'react'
import { useT } from '../lib/i18n.tsx'

const STEP = 2

interface SplitProps { label: string; value: number; min: number; max: number; edge: 'start' | 'end'; onChange: (value: number) => void; onReset: () => void }

/** A line between two panes. Drag it, or focus it and use the arrow keys. A double click restores the default. */
export function Split({ label, value, min, max, edge, onChange, onReset }: SplitProps) {
  const line = useRef<HTMLDivElement>(null)
  /** Moving the line away from the edge that owns the size makes that pane wider. This also turns around in right-to-left text. */
  const sign = () => (edge === 'start' ? 1 : -1) * (getComputedStyle(line.current!).direction === 'rtl' ? -1 : 1)
  const set = (next: number) => onChange(Math.round(Math.min(max, Math.max(min, next)) * 10) / 10)
  const drag = (e: React.PointerEvent) => {
    if (e.button !== 0) return
    e.preventDefault()
    const total = line.current!.parentElement!.clientWidth
    const from = e.clientX
    const move = (now: PointerEvent) => set(value + ((now.clientX - from) / total) * 100 * sign())
    const stop = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', stop); removeEventListener('pointercancel', stop) }
    addEventListener('pointermove', move)
    addEventListener('pointerup', stop)
    addEventListener('pointercancel', stop)
  }
  const keys = (e: React.KeyboardEvent) => {
    const step = { ArrowRight: STEP, ArrowLeft: -STEP }[e.key]
    if (!step) return
    e.preventDefault()
    set(value + step * sign())
  }
  return <div ref={line} className="splitter" role="separator" tabIndex={0} aria-orientation="vertical" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={min} aria-valuemax={max} onPointerDown={drag} onKeyDown={keys} onDoubleClick={onReset} />
}

export interface Sizes { task: number; result: number }
export const DEFAULT_SIZES: Sizes = { task: 27, result: 30 }

interface PanesProps { sizes: Sizes; onSizes: (sizes?: Sizes) => void; task?: ReactNode; work: ReactNode; outcome: ReactNode }

/** Task, code and result side by side. */
export function Panes({ sizes, onSizes, task, work, outcome }: PanesProps) {
  const t = useT()
  const columns = `${task ? `${sizes.task}% 9px ` : ''}minmax(0, 1fr) 9px ${sizes.result}%`
  return (
    <div className="panes" style={{ gridTemplateColumns: columns }}>
      {task && <section className="pane task" aria-label={t('Task')}>{task}</section>}
      {task && <Split label={t('Width of the task')} value={sizes.task} min={18} max={45} edge="start" onChange={(size) => onSizes({ ...sizes, task: size })} onReset={() => onSizes()} />}
      <section className="pane work" aria-label={t('Code')}>{work}</section>
      <Split label={t('Width of the result')} value={sizes.result} min={18} max={45} edge="end" onChange={(size) => onSizes({ ...sizes, result: size })} onReset={() => onSizes()} />
      <section className="pane outcome" aria-label={t('Result')}>{outcome}</section>
    </div>
  )
}
