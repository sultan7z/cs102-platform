import type { ExecutionTrace } from '../../content/visualizer/types.ts'
import type { Files } from '../../content/types.ts'
import { apply, START, TraceError, type ExecutionState } from './engine.ts'
import { references } from './memory.ts'

const creates = ['allocate', 'allocate-array', 'collection']

/** Rules that every state must keep, whatever the program does. */
export function checkState(state: ExecutionState): string[] {
  const problems: string[] = []
  const ids = state.heap.map((o) => o.id)
  if (new Set(ids).size !== ids.length) problems.push('two objects have the same label')
  for (const r of references(state)) if (!ids.includes(r.to)) problems.push(`${r.key} refers to ${r.to}, which does not exist`)
  if (state.flying && !ids.includes(state.flying)) problems.push(`the exception ${state.flying} does not exist`)
  state.frames.forEach((f, i) => { if (i && f.id <= state.frames[i - 1].id) problems.push('the frames are not in the order of the calls') })
  for (const m of state.moving) if (!state.frames.some((f) => f.id === m.frame)) problems.push('a value waits for a call that is over')
  return problems
}

/** Reads a trace from start to end and lists everything that cannot be true. An empty list means that it can be played. */
export function validateTrace(trace: ExecutionTrace, files: Files): string[] {
  const problems: string[] = []
  if (!Array.isArray(trace?.events) || !trace.events.length) return ['the trace has no events']
  const lines = new Map(Object.entries(files).map(([name, code]) => [name, code.split('\n')]))
  let state = START
  for (const event of trace.events) {
    const before = state
    const say = (text: string) => problems.push(`event ${before.step + 1}: ${text}`)
    try {
      state = apply(state, event)
    } catch (e) {
      problems.push(e instanceof TraceError ? e.message : `event ${before.step + 1}: cannot be read`)
      return problems
    }
    const { file, line, from = 1, to = from } = event.at
    const text = lines.get(file)?.[line - 1]
    if (text === undefined) say(`${file}:${line} is not in the program`)
    else if (from < 1 || to < from || to - 1 > text.length) say(`${file}:${line} has no columns ${from} to ${to}`)
    checkState(state).forEach(say)
    if (state.heap.length > before.heap.length && !creates.includes(event.kind)) say(`${event.kind} cannot create an object`)
    if (state.heap.length < before.heap.length) say('an object was lost')
    if (state.heap.some((o, i) => before.heap[i] && (o.id !== before.heap[i].id || o.type !== before.heap[i].type))) say('an object changed its label or its class')
  }
  if (!state.ended) problems.push('the program does not end')
  if (state.console.map((c) => c.text).join('') !== trace.output) problems.push('the steps do not print what the program prints')
  return problems
}
