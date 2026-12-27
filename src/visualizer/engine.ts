import type { ClassArea, ExecutionEvent, ExecutionTrace, HeapObject, JavaValue, SourceLocation, StackFrame, Variable } from '../../content/visualizer/types.ts'

export interface ConsoleEvent { readonly step: number; readonly text: string }

/** A value between two events, which Java has on the operand stack: a new object that is not stored yet, a result that went back to the caller, or an exception that `catch` has just taken. */
export interface Moving { readonly value: JavaValue; readonly from: 'new' | 'return' | 'caught'; /** The call that waits for it. */ readonly frame: number }

/** Everything that is drawn for one step. It is never changed after it was made. */
export interface ExecutionState {
  readonly step: number
  readonly at?: SourceLocation
  /** The oldest call first. */
  readonly frames: readonly StackFrame[]
  /** In the order of creation. */
  readonly heap: readonly HeapObject[]
  readonly classes: readonly ClassArea[]
  readonly console: readonly ConsoleEvent[]
  readonly moving: readonly Moving[]
  /** The exception that is looking for a handler. */
  readonly flying?: string
  readonly ended: boolean
}

export class TraceError extends Error {
  readonly step: number
  constructor(step: number, message: string) {
    super(`event ${step}: ${message}`)
    this.step = step
  }
}

export const START: ExecutionState = { step: -1, frames: [], heap: [], classes: [], console: [], moving: [], ended: false }

export const sameValue = (a: JavaValue | undefined, b: JavaValue | undefined) => JSON.stringify(a) === JSON.stringify(b)
const put = <T>(list: readonly T[], index: number, item: T) => list.map((x, i) => (i === index ? item : x))

/** Applies one event. The event says what happened, so nothing about Java is decided here, only checked. */
export function apply(state: ExecutionState, event: ExecutionEvent): ExecutionState {
  const step = state.step + 1
  const fail = (message: string): never => { throw new TraceError(step, `${event.kind}: ${message}`) }
  if (state.ended) fail('the program has already ended')
  if ((event.kind === 'program-start') !== (step === 0)) fail('a trace has one start, at the beginning')

  let { frames, heap, classes, console, moving, flying, ended } = state
  const top = () => frames.at(-1) ?? fail('no method is running')
  const change = (frame: StackFrame) => { frames = put(frames, frames.length - 1, frame) }
  const find = (id: string) => { const i = heap.findIndex((o) => o.id === id); return i < 0 ? fail(`there is no object ${id}`) : i }
  const known = (value: JavaValue | undefined) => { if (value?.kind === 'reference') find(value.id) }
  /** The statement is over, so no value of this call is on its way any more. */
  const settle = () => { const { id } = top(); moving = moving.filter((m) => m.frame !== id) }
  const write = (fields: readonly Variable[] | undefined, name: string, value: JavaValue) => {
    const i = fields?.findIndex((f) => f.name === name) ?? -1
    return i < 0 ? fail(`there is no field ${name}`) : put(fields!, i, { ...fields![i], value })
  }
  const add = (object: HeapObject) => {
    if (heap.some((o) => o.id === object.id)) fail(`${object.id} exists already`)
    heap = [...heap, object]
  }

  // The first instruction of a handler stores the exception in the variable of `catch`. So whatever follows, this value has left the operand stack.
  moving = moving.filter((m) => m.from !== 'caught')

  switch (event.kind) {
    case 'program-start': break
    case 'program-end':
      if (frames.length) fail('a method is still running')
      ended = true
      break
    case 'class-init':
      if (classes.some((c) => c.name === event.class.name)) fail(`${event.class.name} was prepared before`)
      classes = [...classes, event.class]
      break
    case 'method-call': known(event.receiver); break
    case 'constructor-enter': find(event.id); break
    case 'frame-push':
      if (frames.some((f) => f.id >= event.frame.id)) fail(`frame ${event.frame.id} is not new`)
      known(event.frame.self)
      frames = [...frames, { ...event.frame, variables: [], at: event.at }]
      break
    case 'bind':
    case 'declare': {
      known(event.value)
      const frame = top()
      const { name, type, value } = event
      if (frame.variables.some((v) => v.name === name)) fail(`${name} exists already`)
      if (event.kind === 'declare') settle()
      else { const caller = frames.at(-2)?.id; moving = moving.filter((m) => m.frame !== caller || !sameValue(m.value, value)) }
      change({ ...frame, variables: [...frame.variables, { name, type, value }] })
      break
    }
    case 'assign': {
      known(event.value)
      const frame = top()
      const i = frame.variables.findIndex((v) => v.name === event.name)
      if (i < 0) fail(`there is no variable ${event.name} in ${frame.method}`)
      settle()
      change({ ...frame, variables: put(frame.variables, i, { ...frame.variables[i], value: event.value }) })
      break
    }
    case 'allocate':
    case 'allocate-array':
      add(event.object)
      moving = [...moving, { value: { kind: 'reference', id: event.object.id }, from: 'new', frame: top().id }]
      break
    case 'field-init':
    case 'field-write':
      known(event.value)
      if (event.class !== undefined) {
        const i = classes.findIndex((c) => c.name === event.class)
        if (i < 0) fail(`the class ${event.class} is not prepared`)
        classes = put(classes, i, { ...classes[i], fields: write(classes[i].fields, event.field, event.value) })
      } else {
        const i = find(event.id!)
        heap = put(heap, i, { ...heap[i], fields: write(heap[i].fields, event.field, event.value) })
      }
      settle()
      break
    case 'element-write': {
      known(event.value)
      const i = find(event.id)
      const { elements = [] } = heap[i]
      if (heap[i].shape !== 'array' || !(event.index in elements)) fail(`${event.id} has no element ${event.index}`)
      heap = put(heap, i, { ...heap[i], elements: put(elements, event.index, event.value) })
      // The array itself may still wait for its variable.
      const { id } = top()
      moving = moving.filter((m) => m.frame !== id || (m.value.kind === 'reference' && m.value.id === event.id))
      break
    }
    case 'collection':
      find(event.id)
      for (const object of event.objects) {
        const i = heap.findIndex((o) => o.id === object.id)
        if (i >= 0) heap = put(heap, i, object)
        else if (object.internal) heap = [...heap, object]
        else fail(`${object.id} was never created`)
      }
      settle()
      break
    case 'branch':
    case 'loop': settle(); break
    case 'output':
      console = [...console, { step, text: event.text }]
      settle()
      break
    case 'method-return':
      known(event.value)
      settle()
      if (event.value) change({ ...top(), returns: event.value })
      break
    case 'constructor-exit': find(event.id); settle(); break
    case 'frame-pop': {
      const frame = top()
      if (frame.id !== event.id) fail(`frame ${event.id} is not the newest one`)
      frames = frames.slice(0, -1)
      moving = moving.filter((m) => m.frame !== frame.id)
      const caller = frames.at(-1)
      if (frame.returns && caller) moving = [...moving, { value: frame.returns, from: 'return', frame: caller.id }]
      break
    }
    case 'throw':
      find(event.id)
      flying = event.id
      settle()
      break
    case 'propagate':
    case 'finally':
      if (flying !== event.id) fail(`${event.id} was not thrown`)
      settle()
      break
    case 'catch':
      if (flying !== event.id) fail(`${event.id} was not thrown`)
      flying = undefined
      settle()
      moving = [...moving, { value: { kind: 'reference', id: event.id }, from: 'caught', frame: top().id }]
      break
    default: fail('this kind of event is not supported')
  }

  if (!['frame-pop', 'program-start', 'program-end'].includes(event.kind)) change({ ...top(), at: event.at })
  if (event.gone) {
    const frame = top()
    for (const name of event.gone) if (!frame.variables.some((v) => v.name === name)) fail(`${name} cannot disappear, it is not there`)
    change({ ...frame, variables: frame.variables.filter((v) => !event.gone!.includes(v.name)) })
  }
  return { step, at: event.at, frames, heap, classes, console, moving, flying, ended }
}

/** Distance between the states that are kept. Everything between them is calculated again, which takes far less than a millisecond. */
const KEEP = 32

export interface Timeline {
  readonly length: number
  /** The state when event `step` is complete. The same step always gives the same state, whatever was asked before. */
  at: (step: number) => ExecutionState
}

export function createTimeline({ events }: Pick<ExecutionTrace, 'events'>): Timeline {
  const kept: ExecutionState[] = [START]
  let last = START
  const at = (wanted: number) => {
    const step = Math.max(0, Math.min(Math.trunc(wanted), events.length - 1))
    const before = kept[Math.min(kept.length - 1, Math.floor((step + 1) / KEEP))]
    let state = last.step <= step && last.step >= before.step ? last : before
    while (state.step < step) {
      state = apply(state, events[state.step + 1])
      if ((state.step + 1) % KEEP === 0 && (state.step + 1) / KEEP === kept.length) kept.push(state)
    }
    last = state
    return state
  }
  return { length: events.length, at }
}
