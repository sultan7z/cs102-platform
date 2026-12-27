/** What proves a trace: the recorder that stops a real JDK 8 at every instruction, and the comparisons with it. */
import { execFile, execFileSync } from 'node:child_process'
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'
import type { Files } from '../content/types.ts'
import type { ExecutionEvent, ExecutionTrace, HeapObject, JavaValue } from '../content/visualizer/types.ts'
import { createTimeline, type ExecutionState } from '../src/visualizer/engine.ts'
import { references } from '../src/visualizer/memory.ts'
import { validateTrace } from '../src/visualizer/validate.ts'
import { jdk, jdkEnv } from './jdk.ts'

const root = path.join(import.meta.dirname, '..')

export interface Memory {
  frames: { method: string; class: string; self?: JavaValue; variables: { name: string; type: string; value: JavaValue }[] }[]
  heap: HeapObject[]
  classes: unknown[]
  printed: string
}
export interface Recording { output: string; events: ExecutionEvent[]; snapshots: { after: number; state: Memory }[]; returns: JavaValue[] }

export function buildRecorder() {
  const out = mkdtempSync(path.join(tmpdir(), 'recorder-'))
  const sources = readdirSync(path.join(root, 'java/recorder')).map((f) => path.join(root, 'java/recorder', f))
  execFileSync(`${jdk}/bin/javac`, ['-XDignore.symbol.file', '-cp', `${jdk}/lib/tools.jar`, '-d', out, ...sources], { env: jdkEnv })
  return out
}

export async function record(recorder: string, example: { files: Files }): Promise<Recording> {
  const folder = mkdtempSync(path.join(tmpdir(), 'trace-'))
  for (const [name, code] of Object.entries(example.files)) writeFileSync(path.join(folder, name), code)
  try {
    const { stdout } = await promisify(execFile)(`${jdk}/bin/java`, ['-Dfile.encoding=UTF-8', '-cp', `${recorder}:${jdk}/lib/tools.jar`, 'TraceRecorder', folder], { cwd: folder, env: jdkEnv, timeout: 60_000, maxBuffer: 1 << 28 })
    return JSON.parse(stdout) as Recording
  } finally {
    rmSync(folder, { recursive: true })
  }
}

const sorted = <T>(list: readonly T[], key: (x: T) => string) => [...list].sort((a, b) => (key(a) < key(b) ? -1 : 1))
/** Keys in one order, so that two equal things have the same text. */
export const canonical = (value: unknown) => JSON.stringify(value, (_, v: unknown) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v))

/** The first difference between the state of the app and the memory of the machine. */
export function difference(state: ExecutionState, real: Memory): string | undefined {
  const frames = state.frames.map((f) => ({ method: f.method, class: f.class, ...f.self && { self: f.self }, variables: sorted(f.variables.map(({ name, type, value }) => ({ name, type, value })), (v) => v.name) }))
  const machine = real.frames.map((f) => ({ ...f, variables: sorted(f.variables, (v) => v.name) }))
  if (canonical(frames) !== canonical(machine)) return `the stack differs:\n  app  ${canonical(frames)}\n  Java ${canonical(machine)}`
  if (canonical(state.classes) !== canonical(real.classes)) return `the static fields differ:\n  app  ${canonical(state.classes)}\n  Java ${canonical(real.classes)}`
  // The debugger cannot see an object that lies only on the operand stack. Until a variable, a field or a call has it, it is not compared.
  const held = new Set(references(state).filter((r) => r.slot.kind !== 'moving').map((r) => r.to))
  const seen = new Map(real.heap.map((o) => [o.id, o]))
  for (const { implicit: _, ...object } of state.heap) {
    const other = seen.get(object.id)
    if (!other) { if (held.has(object.id)) return `${object.id} does not exist in Java`; continue }
    seen.delete(object.id)
    if (canonical(object) !== canonical(other)) return `${object.id} differs:\n  app  ${canonical(object)}\n  Java ${canonical(other)}`
  }
  if (seen.size) return `the app does not know ${[...seen.keys()].join()}`
  const printed = state.console.map((c) => c.text).join('')
  return printed === real.printed ? undefined : `the output differs: ${JSON.stringify(printed)} and ${JSON.stringify(real.printed)}`
}

export function compare(events: readonly ExecutionEvent[], { snapshots, returns }: Recording): string | undefined {
  const timeline = createTimeline({ events })
  const results = events.flatMap((e, i) => (e.kind === 'method-return' && e.value ? [timeline.at(i).frames.at(-1)!.returns] : []))
  if (canonical(results) !== canonical(returns)) return `the calls return ${canonical(results)}, and in Java ${canonical(returns)}`
  for (const { after, state } of snapshots) {
    const found = difference(timeline.at(after), state)
    if (found) return `after event ${after} (${events[after].kind}) ${found}`
  }
  const last = snapshots.at(-1)!.state
  const lost = timeline.at(events.length - 1).heap.filter((o) => !last.heap.some((x) => x.id === o.id))
  return lost.length ? `${lost.map((o) => o.id).join()} was never seen in Java` : undefined
}

/** These events stand at the head of a method or a program, where no line of code runs. */
const HEADS = ['program-start', 'program-end', 'frame-push', 'bind']

/** The lines must come in the order that a second tool saw: the changed classes of the harness, without any debugger. */
export function lineOrder(events: readonly ExecutionEvent[], lines: { file: string; line: number }[]): string | undefined {
  let from = 0
  // The line where each open call stands. After a call ends, its caller goes on in the middle of a line, which no tool reports again.
  const open: string[] = []
  for (const [i, e] of events.entries()) {
    const line = `${e.at.file}:${e.at.line}`
    if (e.kind === 'frame-push') open.push('')
    if (!HEADS.includes(e.kind) && open.at(-1) !== line) {
      const next = lines.findIndex((l, at) => at >= from && `${l.file}:${l.line}` === line)
      if (next < 0) return `event ${i} (${e.kind}) at line ${e.at.line} does not fit the order in which the lines run`
      from = next + 1
      if (open.length) open[open.length - 1] = line
    }
    if (e.kind === 'frame-pop') open.pop()
  }
  return undefined
}

/** Puts one mistake into the trace after the other. A check that lets one pass would prove nothing. */
export function plantMistakes(trace: ExecutionTrace, example: { files: Files }, recording: Recording) {
  let planted = 0
  const missed: string[] = []
  const wrong = (step: number, what: string, change: (e: Record<string, unknown>) => void) => {
    const events = structuredClone(trace.events) as ExecutionEvent[]
    change(events[step] as unknown as Record<string, unknown>)
    planted++
    if (!validateTrace({ ...trace, events }, example.files).length && !compare(events, recording)) missed.push(`${what} at event ${step}`)
  }
  trace.events.forEach((e, step) => {
    if ('value' in e && e.value) wrong(step, 'a wrong value', (x) => { x.value = e.value?.kind === 'null' ? { kind: 'string', text: '?' } : { kind: 'null' } })
    if (e.kind === 'output') wrong(step, 'wrong output', (x) => { x.text = e.text === 'x\n' ? 'y\n' : 'x\n' })
    if (e.kind === 'frame-push') wrong(step, 'a wrong method', (x) => { x.frame = { ...e.frame, method: 'x' } })
    if ('name' in e) wrong(step, 'a wrong variable', (x) => { x.name = 'zz' })
    if (e.kind === 'field-write' || e.kind === 'field-init') wrong(step, 'a wrong field', (x) => { x.field = 'zz' })
    if (e.kind === 'element-write') wrong(step, 'a wrong index', (x) => { x.index = e.index === 0 ? 1 : 0 })
    if (e.kind === 'collection') wrong(step, 'a wrong list', (x) => { x.objects = e.objects.map((o) => (o.elements ? { ...o, elements: [...o.elements, { kind: 'null' }] } : { ...o, fields: o.fields!.map((f) => ({ ...f, value: { kind: 'null' } })) })) })
  })
  return { planted, missed }
}
