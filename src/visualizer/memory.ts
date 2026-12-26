import type { ExecutionEvent, HeapObject, JavaValue, StackFrame, Variable } from '../../content/visualizer/types.ts'
import { sameValue, type ExecutionState } from './engine.ts'

/** The places that can hold a value. A key stays the same from step to step, so a row on the screen and its arrow keep their identity. */
export const keys = {
  variable: (frame: number, name: string) => `v/${frame}/${name}`,
  self: (frame: number) => `v/${frame}/this`,
  returns: (frame: number) => `r/${frame}`,
  moving: (frame: number) => `m/${frame}`,
  field: (id: string, name: string) => `f/${id}/${name}`,
  element: (id: string, index: number) => `e/${id}/${index}`,
  static: (name: string, field: string) => `s/${name}/${field}`,
}

export type Holder =
  | { in: 'frame'; frame: StackFrame }
  | { in: 'object'; object: HeapObject }
  | { in: 'class'; name: string }

/** One place in memory and what it holds now. */
export interface Slot { key: string; name: string; type?: string; value: JavaValue; holder: Holder; kind: 'variable' | 'this' | 'return' | 'moving' | 'field' | 'element' | 'static' }

export const shortMethod = (method: string) => method.replace(/^.*\.(?=\w+\()/, '')

export function slots(state: ExecutionState): Slot[] {
  const all: Slot[] = []
  for (const frame of state.frames) {
    const holder: Holder = { in: 'frame', frame }
    if (frame.self) all.push({ key: keys.self(frame.id), name: 'this', type: frame.class, value: frame.self, holder, kind: 'this' })
    for (const v of frame.variables) all.push({ key: keys.variable(frame.id, v.name), ...v, holder, kind: 'variable' })
    if (frame.returns) all.push({ key: keys.returns(frame.id), name: 'return', value: frame.returns, holder, kind: 'return' })
    for (const m of state.moving.filter((m) => m.frame === frame.id).slice(-1)) all.push({ key: keys.moving(frame.id), name: m.from, value: m.value, holder, kind: 'moving' })
  }
  for (const c of state.classes) for (const f of c.fields) all.push({ key: keys.static(c.name, f.name), ...f, holder: { in: 'class', name: c.name }, kind: 'static' })
  for (const object of state.heap) {
    const holder: Holder = { in: 'object', object }
    for (const f of object.fields ?? []) all.push({ key: keys.field(object.id, f.name), name: f.name, type: f.type, value: f.value, holder, kind: 'field' })
    object.elements?.forEach((value, i) => all.push({ key: keys.element(object.id, i), name: `[${i}]`, value, holder, kind: 'element' }))
  }
  return all
}

export interface Reference { key: string; to: string; slot: Slot }
export const references = (state: ExecutionState): Reference[] => slots(state).flatMap((slot) => (slot.value.kind === 'reference' ? [{ key: slot.key, to: slot.value.id, slot }] : []))

/** The objects that the program can still get to. The rest is eligible for garbage collection, and nobody can say when that happens. */
export function reachable(state: ExecutionState): Set<string> {
  const all = references(state)
  const found = new Set<string>(state.flying ? [state.flying] : [])
  for (const m of state.moving) if (m.value.kind === 'reference') found.add(m.value.id)
  for (const r of all) if (r.slot.holder.in !== 'object') found.add(r.to)
  const inside = new Map<string, string[]>()
  for (const { to, slot: { holder } } of all) if (holder.in === 'object') inside.set(holder.object.id, [...inside.get(holder.object.id) ?? [], to])
  // A set also visits what is added on the way.
  for (const id of found) for (const to of inside.get(id) ?? []) found.add(to)
  return found
}

/** Everything that is different after a step: places with a new value, and new objects and frames under their own names. */
export function changes(before: ExecutionState | undefined, after: ExecutionState): Set<string> {
  const old = new Map(before ? slots(before).map((s) => [s.key, s.value]) : [])
  const found = new Set(slots(after).filter((s) => !old.has(s.key) || !sameValue(old.get(s.key), s.value)).map((s) => s.key))
  const objects = new Set(before?.heap.map((o) => o.id))
  for (const o of after.heap) if (!objects.has(o.id)) found.add(o.id)
  const frames = new Set(before?.frames.map((f) => f.id))
  for (const f of after.frames) if (!frames.has(f.id)) found.add(`frame/${f.id}`)
  return found
}

const MOST_COLUMNS = 3

/**
 * The column of every object, for the whole trace, so that an object never moves to another column while the student watches.
 * An object that other objects refer to stands to the right of them. Objects of the same class, such as the nodes of a list, share a column.
 */
export function columns(events: readonly ExecutionEvent[]): Map<string, number> {
  const types = new Map<string, string>()
  const links: [string, string][] = []
  const link = (from: string, value: JavaValue) => { if (value.kind === 'reference') links.push([from, value.id]) }
  const read = (o: HeapObject) => {
    types.set(o.id, o.type)
    o.fields?.forEach((f: Variable) => link(o.id, f.value))
    o.elements?.forEach((v) => link(o.id, v))
  }
  for (const e of events) {
    if (e.kind === 'allocate' || e.kind === 'allocate-array') read(e.object)
    else if (e.kind === 'collection') e.objects.forEach(read)
    else if ((e.kind === 'field-init' || e.kind === 'field-write') && e.id) link(e.id, e.value)
    else if (e.kind === 'element-write') link(e.id, e.value)
  }
  const column = new Map([...types.keys()].map((id) => [id, 0]))
  for (let round = 1; round < MOST_COLUMNS; round++) {
    for (const [from, to] of links) {
      if (types.get(from) !== types.get(to)) column.set(to, Math.min(MOST_COLUMNS - 1, Math.max(column.get(to)!, column.get(from)! + 1)))
    }
  }
  return column
}
