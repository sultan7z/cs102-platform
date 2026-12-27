import { Fragment, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import type { HeapObject, JavaValue, StackFrame, Variable } from '../../content/visualizer/types.ts'
import { useT } from '../lib/i18n.tsx'
import { Pointer } from '../ui/Icon.tsx'
import { MOVING, valueText } from './describe.ts'
import type { ExecutionState, Moving } from './engine.ts'
import { wires, type Box, type Port, type Wire } from './layout.ts'
import { keys, references, shortMethod, type Reference } from './memory.ts'

/** What the student chose to look at: a place in memory or an object. */
export type Selected = { slot: string } | { object: string }

export interface View {
  state: ExecutionState
  changed: ReadonlySet<string>
  alive: ReadonlySet<string>
  selected?: Selected
  onSelect: (what?: Selected) => void
}

const pointsAt = (list: Reference[], selected?: Selected) => (selected && 'slot' in selected ? list.find((r) => r.key === selected.slot)?.to : undefined)

/** How a holder of a reference is named in a list, such as "main(): s1" or "Node#1: next". */
function Holder({ slot }: Reference) {
  const t = useT()
  const { holder } = slot
  const place = holder.in === 'frame' ? shortMethod(holder.frame.method) : holder.in === 'class' ? holder.name : holder.object.id
  if (slot.kind === 'moving') return <><code dir="ltr">{place}:</code> {t(MOVING[slot.name as Moving['from']])}</>
  return <code dir="ltr">{place}: {slot.name}</code>
}

export function Holders({ list, flying }: { list: Reference[]; flying: boolean }) {
  const t = useT()
  if (!list.length) return flying ? t('only the exception that is on its way') : t('the running expression')
  return list.map((r, i) => <span key={r.key}>{i > 0 && t.comma}<Holder {...r} /></span>)
}

function Row({ view, id, name, type, value, note }: { view: View; id: string; name: string; type?: string; value: JavaValue; note?: ReactNode }) {
  const t = useT()
  const { changed, selected, onSelect } = view
  const chosen = selected && 'slot' in selected && selected.slot === id
  const marked = value.kind === 'reference' && selected && 'object' in selected && selected.object === value.id
  const fresh = changed.has(id)
  return (
    <button type="button" className={`slot ${value.kind}${fresh ? ' fresh' : ''}${marked ? ' linked' : ''}`} aria-pressed={!!chosen} onClick={() => onSelect(chosen ? undefined : { slot: id })}>
      {fresh && <Pointer />}
      <span className="name">{name}{type && <small>{type.split(/(?<=<)/).map((part, i) => <Fragment key={i}>{i > 0 && <wbr />}{part}</Fragment>)}</small>}{note}</span>
      <span className="value">{valueText(value)}{value.kind === 'reference' && <i className="port" data-port={id} data-to={value.id} />}</span>
      {fresh && <span className="sr">{t('changed in this step')}</span>}
    </button>
  )
}

export function Stack({ view, focus }: { view: View; focus?: boolean }) {
  const t = useT()
  const { state } = view
  const active = state.frames.at(-1)
  return (
    <div className="stack-list">
      {[...state.frames].reverse().map((frame) => <Frame key={frame.id} view={view} frame={frame} active={frame === active} closed={focus && frame !== active} />)}
      {!state.frames.length && <p className="empty" dir="auto">{state.step > 0 ? t('The stack is empty.') : t('No method is running yet.')}</p>}
    </div>
  )
}

/** Static fields belong to a class. They are neither in a frame nor in an object, so they have a place of their own. */
export function Classes({ view }: { view: View }) {
  const t = useT()
  const { classes } = view.state
  if (!classes.length) return null
  return (
    <div className="stack-list class-list">
      <h3 dir="auto">{t('Classes')}</h3>
      {classes.map((c) => (
        <section key={c.name} className="class-area">
          <h4><span dir="auto">{t('Static fields of')}</span> <code>{c.name}</code></h4>
          {c.fields.map((f) => <Row key={f.name} view={view} id={keys.static(c.name, f.name)} name={f.name} type={f.type} value={f.value} />)}
        </section>
      ))}
    </div>
  )
}

function Frame({ view, frame, active, closed }: { view: View; frame: StackFrame; active: boolean; closed?: boolean }) {
  const t = useT()
  const { state, changed } = view
  const moving = state.moving.filter((m) => m.frame === frame.id).at(-1)
  return (
    <section className={`frame${active ? ' active' : ''}${changed.has(`frame/${frame.id}`) ? ' fresh' : ''}`}>
      <h4><code>{shortMethod(frame.method)}</code><small dir="auto">{frame.kind === 'initializer' && `${t('static part')}, `}{active ? t('running') : t('waiting')}</small></h4>
      {!closed && (
        <>
          {frame.self && <Row view={view} id={keys.self(frame.id)} name="this" type={frame.class} value={frame.self} />}
          {frame.variables.map((v: Variable) => <Row key={v.name} view={view} id={keys.variable(frame.id, v.name)} name={v.name} type={v.type} value={v.value} />)}
          {!frame.self && !frame.variables.length && !frame.returns && !moving && <p className="nothing" dir="auto">{t('no variables yet')}</p>}
          {frame.returns && <Row view={view} id={keys.returns(frame.id)} name="return" value={frame.returns} />}
          {moving && <Row view={view} id={keys.moving(frame.id)} name={t(MOVING[moving.from])} value={moving.value} />}
        </>
      )}
    </section>
  )
}

function Card({ view, object, incoming }: { view: View; object: HeapObject; incoming?: Reference[] }) {
  const t = useT()
  const { state, changed, alive, selected, onSelect } = view
  const chosen = selected && 'object' in selected && selected.object === object.id
  const target = pointsAt(references(state), selected) === object.id
  const lost = !alive.has(object.id)
  const caught = state.moving.some((m) => m.from === 'caught' && m.value.kind === 'reference' && m.value.id === object.id)
  // References stand in rows, so that each has room for its arrow. Plain values stand side by side, like the cells of an array.
  const inRows = object.shape === 'list' || object.elements?.some((v) => v.kind === 'reference')
  return (
    <section className={`object ${object.shape}${changed.has(object.id) ? ' fresh' : ''}${chosen || target ? ' linked' : ''}${lost ? ' lost' : ''}${state.flying === object.id ? ' flying' : ''}`} data-object={object.id}>
      <button type="button" className="title" aria-pressed={!!chosen} onClick={() => onSelect(chosen ? undefined : { object: object.id })}>
        {changed.has(object.id) && <Pointer />}<code>{object.id}</code>
        <small dir="auto">{state.flying === object.id ? t('thrown') : caught ? t('caught') : object.internal ? t('inside the list') : object.library ? t('Java library') : object.shape === 'array' ? t('array') : t('object')}</small>
      </button>
      {object.fields?.map((f) => <Row key={f.name} view={view} id={keys.field(object.id, f.name)} name={f.name} type={f.type} value={f.value} note={f.owner && f.owner !== object.type ? <small dir="auto">{t('from {name}', { name: f.owner })}</small> : undefined} />)}
      {!object.fields?.length && !object.elements && <p className="nothing" dir="auto">{t('no fields')}</p>}
      {object.elements && inRows && object.elements.map((v, i) => <Row key={i} view={view} id={keys.element(object.id, i)} name={`[${i}]`} value={v} />)}
      {object.elements && !inRows && object.elements.length > 0 && (
        <ol className="cells">
          {object.elements.map((v, i) => {
            const id = keys.element(object.id, i)
            const pressed = !!selected && 'slot' in selected && selected.slot === id
            return <li key={i}><i>{i}</i><button type="button" className={changed.has(id) ? 'fresh' : undefined} aria-label={`[${i}] ${valueText(v)}`} aria-pressed={pressed} onClick={() => onSelect(pressed ? undefined : { slot: id })}>{valueText(v)}</button></li>
          })}
        </ol>
      )}
      {object.shape === 'array' && <p className="length">length {object.elements!.length}</p>}
      {object.shape === 'list' && !object.elements?.length && <p className="nothing" dir="auto">{t('no elements')}</p>}
      {lost && <p className="lost-note" dir="auto">{t('Nothing leads here any more')}</p>}
      {incoming && !lost && <p className="incoming" dir="auto">{t('Referred to by')} <Holders list={incoming} flying={state.flying === object.id} /></p>}
    </section>
  )
}

/** `lists` writes the names of the references on each card, for screens where no arrow can be drawn. */
export function Heap({ view, columns, lists }: { view: View; columns: ReadonlyMap<string, number>; lists?: boolean }) {
  const t = useT()
  const { heap } = view.state
  const all = references(view.state)
  if (!heap.length) return <p className="empty" dir="auto">{t('No objects yet.')}</p>
  const used = [0, 1, 2].map((c) => heap.filter((o) => (columns.get(o.id) ?? 0) === c)).filter((c) => c.length)
  return <div className="heap-columns">{used.map((list, i) => <div key={i}>{list.map((o) => <Card key={o.id} view={view} object={o} incoming={lists ? all.filter((r) => r.to === o.id) : undefined} />)}</div>)}</div>
}

const sameWires = (a: Wire[], b: Wire[]) => a.length === b.length && a.every((w, i) => w.key === b[i].key && w.path === b[i].path && w.head === b[i].head)

/** Draws the stack, the heap and the arrows between them. The arrows are measured again when a step or the size of the panel changes. */
export function MemoryPicture({ view, columns, arrows, focus }: { view: View; columns: ReadonlyMap<string, number>; arrows: boolean; focus: boolean }) {
  const t = useT()
  const area = useRef<HTMLDivElement>(null)
  const [lines, setLines] = useState<Wire[]>([])
  const { state, changed, selected } = view
  useLayoutEffect(() => {
    const root = area.current
    if (!arrows || !root) return
    const measure = () => {
      const origin = root.getBoundingClientRect()
      const box = (el: Element): Box => { const r = el.getBoundingClientRect(); return { left: r.left - origin.left, right: r.right - origin.left, top: r.top - origin.top, bottom: r.bottom - origin.top } }
      const ports = [...root.querySelectorAll<HTMLElement>('[data-port]')].map((el): Port => { const b = box(el); return { key: el.dataset.port!, to: el.dataset.to!, x: (b.left + b.right) / 2, y: (b.top + b.bottom) / 2 } })
      const objects = new Map([...root.querySelectorAll<HTMLElement>('[data-object]')].map((el) => [el.dataset.object!, box(el)]))
      const next = wires(ports, objects)
      setLines((old) => (sameWires(old, next) ? old : next))
    }
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(root)
    return () => watch.disconnect()
  }, [state, arrows, focus])
  // A tall picture scrolls inside its panel. What changed must not stay outside.
  useEffect(() => { (area.current?.querySelector('.slot.fresh, .cells .fresh') ?? area.current?.querySelector('.fresh'))?.scrollIntoView({ block: 'nearest', inline: 'nearest' }) }, [state])
  const lit = (w: Wire) => !!selected && ('slot' in selected ? selected.slot === w.key : selected.object === w.to)
  const some = lines.some(lit)
  return (
    <div className="picture" ref={area}>
      <div className="stack-side"><h3 dir="auto">{t('Stack')}</h3><Stack view={view} focus={focus} /><Classes view={view} /></div>
      <div className="heap-side"><h3 dir="auto">{t('Heap')}</h3><Heap view={view} columns={columns} /></div>
      {arrows && (
        <svg className="wires" aria-hidden="true">
          {lines.map((w) => <g key={w.key} className={lit(w) ? 'lit' : some ? 'dim' : changed.has(w.key) ? 'fresh' : undefined}><path className="wire" d={w.path} /><path className="head" d={w.head} /></g>)}
        </svg>
      )}
    </div>
  )
}
