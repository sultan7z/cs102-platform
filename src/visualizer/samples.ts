import { readdirSync, readFileSync } from 'node:fs'
import { entries } from '../../content/visualizer/catalog.ts'
import type { ExecutionEvent, ExecutionTrace, VisualExample } from '../../content/visualizer/types.ts'
import { prepare } from './load.ts'

/** Test help only: reads every example and its recorded trace from the disk. */
const root = new URL('../../content/visualizer/', import.meta.url).pathname
export const files = { examples: readdirSync(`${root}examples`), recorded: readdirSync(`${root}recorded`) }

export const read = async (id: string) => {
  const { example } = await import(`../../content/visualizer/examples/${id}.ts`) as { example: VisualExample }
  const trace = JSON.parse(readFileSync(`${root}recorded/${id}.json`, 'utf8')) as ExecutionTrace
  return { id, ...prepare(example, trace) }
}
export const all = await Promise.all(entries.map((e) => read(e.id)))
export const sample = (id: string) => all.find((x) => x.id === id)!

export const at = { file: 'Main.java', line: 1 }
const start: ExecutionEvent[] = [{ kind: 'program-start', at }, { kind: 'frame-push', at, frame: { id: 1, kind: 'static', class: 'Main', method: 'Main.main()' } }]
export const inMain = (...events: ExecutionEvent[]): ExecutionEvent[] => [...start, ...events]
export const end: ExecutionEvent[] = [{ kind: 'method-return', at, runs: 'Main.main()' }, { kind: 'frame-pop', at, id: 1 }, { kind: 'program-end', at }]
export const int = (n: number) => ({ kind: 'primitive', type: 'int', text: String(n) }) as const
export const ref = (id: string) => ({ kind: 'reference', id }) as const
export const none = { kind: 'null' } as const

/** A program that is much longer than any example: a loop that fills a list-like chain of objects. */
export function longTrace(rounds: number): ExecutionEvent[] {
  const events = inMain({ kind: 'declare', at, name: 'i', type: 'int', value: int(0) }, { kind: 'declare', at, name: 'node', type: 'Node', value: none })
  for (let i = 1; i <= rounds; i++) {
    const id = `Node#${i}`
    events.push(
      { kind: 'loop', at, condition: 'i < n', result: true, round: i },
      { kind: 'allocate', at, object: { id, type: 'Node', shape: 'object', fields: [{ name: 'next', type: 'Node', value: none }] } },
      { kind: 'field-write', at, id, field: 'next', value: i > 1 ? ref(`Node#${i - 1}`) : none },
      { kind: 'assign', at, name: 'node', type: 'Node', value: ref(id) },
      { kind: 'assign', at, name: 'i', type: 'int', value: int(i) },
    )
  }
  return [...events, ...end]
}
