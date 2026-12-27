/**
 * Records and proves the traces of the visualizer. `npm run traces` checks, `npm run traces -- --write` also saves. Ids limit the run.
 * Each program runs twice on a real JDK 8: alone, and under the debugger interface. The second run gives the events and,
 * read separately from the stopped machine, the memory after them. Here the engine of the app replays the events,
 * and every state must be equal to that memory.
 */
import { execFile, execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'
import { entries } from '../content/visualizer/catalog.ts'
import type { ExecutionEvent, ExecutionTrace, HeapObject, JavaValue, VisualExample } from '../content/visualizer/types.ts'
import type { Text } from '../content/types.ts'
import { createTimeline, type ExecutionState } from '../src/visualizer/engine.ts'
import { references } from '../src/visualizer/memory.ts'
import { answer, locate } from '../src/visualizer/questions.ts'
import { comeBack, validateTrace } from '../src/visualizer/validate.ts'
import { jdk, jdkEnv, runOnJdk8 } from './jdk.ts'

interface Memory {
  frames: { method: string; class: string; self?: JavaValue; variables: { name: string; type: string; value: JavaValue }[] }[]
  heap: HeapObject[]
  classes: unknown[]
  printed: string
}
interface Recording { output: string; events: ExecutionEvent[]; snapshots: { after: number; state: Memory }[]; returns: JavaValue[] }

const write = process.argv.includes('--write')
const only = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const root = path.join(import.meta.dirname, '..')
const chosen = entries.filter((e) => !only.length || only.includes(e.id))
const problems: string[] = []
const fail = (id: string, text: string) => void problems.push(`${id}: ${text}`)

function buildRecorder() {
  const out = mkdtempSync(path.join(tmpdir(), 'recorder-'))
  const sources = readdirSync(path.join(root, 'java/recorder')).map((f) => path.join(root, 'java/recorder', f))
  execFileSync(`${jdk}/bin/javac`, ['-XDignore.symbol.file', '-cp', `${jdk}/lib/tools.jar`, '-d', out, ...sources], { env: jdkEnv })
  return out
}

async function record(recorder: string, example: VisualExample): Promise<Recording> {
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
const canonical = (value: unknown) => JSON.stringify(value, (_, v: unknown) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v))

/** The first difference between the state of the app and the memory of the machine. */
function difference(state: ExecutionState, real: Memory): string | undefined {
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

function compare(events: readonly ExecutionEvent[], { snapshots, returns }: Recording): string | undefined {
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
function lineOrder(events: readonly ExecutionEvent[], lines: { file: string; line: number }[]): string | undefined {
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
function plantMistakes(trace: ExecutionTrace, example: VisualExample, recording: Recording) {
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
    if (e.kind === 'output') wrong(step, 'wrong output', (x) => { x.text = 'x\n' })
    if (e.kind === 'frame-push') wrong(step, 'a wrong method', (x) => { x.frame = { ...e.frame, method: 'x' } })
    if ('name' in e) wrong(step, 'a wrong variable', (x) => { x.name = 'zz' })
    if (e.kind === 'field-write' || e.kind === 'field-init') wrong(step, 'a wrong field', (x) => { x.field = 'zz' })
    if (e.kind === 'element-write') wrong(step, 'a wrong index', (x) => { x.index = e.index === 0 ? 1 : 0 })
    if (e.kind === 'collection') wrong(step, 'a wrong list', (x) => { x.objects = e.objects.map((o) => (o.elements ? { ...o, elements: [...o.elements, { kind: 'null' }] } : { ...o, fields: o.fields!.map((f) => ({ ...f, value: { kind: 'null' } })) })) })
  })
  return { planted, missed }
}

function checkText(id: string, text: Text | undefined) {
  if (!text) return
  if (!text.en.trim() || !/[\u0600-\u06ff]/.test(text.ar)) fail(id, 'needs English and Arabic')
  for (const [language, value] of Object.entries(text) as [string, string][]) if ((value.split('`').length - 1) % 2) fail(id, `unbalanced backticks (${language})`)
  if (text.en.includes('`') && !text.ar.includes('`')) fail(id, 'Arabic lost the code terms')
}

/** Everything a person wrote: it must point at real events, and every question must have its real answer among the options. */
function checkWriting(id: string, example: VisualExample, trace: ExecutionTrace) {
  for (const [name, code] of Object.entries(example.files)) code.split('\n').forEach((l, i) => { if (l.length > 72) fail(id, `${name}:${i + 1} is longer than 72 characters`) })
  const timeline = createTimeline(trace)
  const used = new Set<number>()
  for (const note of example.notes) {
    const step = locate(trace.events, example.files, note.on)
    if (step < 0) fail(id, `no event for the note ${JSON.stringify(note.on)}`)
    if (used.has(step)) fail(id, `two notes for event ${step}`)
    used.add(step)
    for (const text of [note.why, note.mistake, note.deeper]) checkText(`${id} note ${JSON.stringify(note.on)}`, text)
  }
  for (const c of example.checkpoints) {
    const where = `${id} question ${JSON.stringify(c.on)}`
    checkText(where, c.question)
    checkText(where, c.mistake)
    const step = locate(trace.events, example.files, c.on)
    if (step < 1) { fail(where, 'no event'); continue }
    const right = answer(c.ask, trace.events, timeline, step)
    if (right === undefined) fail(where, 'the event has no such answer')
    else if (!c.options.includes(right)) fail(where, `the answer is ${right}, which is not an option`)
    if (c.options.length < 2 || new Set(c.options).size !== c.options.length) fail(where, 'bad options')
  }
}

const examples = await Promise.all(chosen.map(async ({ id }) => {
  const { example } = await import(`../content/visualizer/examples/${id}.ts`) as { example: VisualExample }
  return { id, example }
}))
const plain = await runOnJdk8(examples.flatMap(({ id, example: { files } }) => [{ id, files }, { id: `${id}/lines`, files, mode: 'record' as const }]))
const recorder = buildRecorder()
const recordings = new Map<string, Recording>()
const queue = [...examples]
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let next = queue.shift(); next; next = queue.shift()) {
    const { id, example } = next
    await record(recorder, example).then((r) => recordings.set(id, r), (e: { stderr?: string; message: string }) => fail(id, `cannot be recorded: ${e.stderr || e.message}`))
  }
}))
rmSync(recorder, { recursive: true })

const total = { events: 0, states: 0, planted: 0 }
for (const { id, example } of examples) {
  const recording = recordings.get(id)
  const alone = plain.get(id)!
  if (!recording) continue
  if (alone.errors.length || alone.runs[0].failure) { fail(id, `does not run: ${alone.errors[0]?.message ?? alone.runs[0].failure}`); continue }
  if (alone.runs[0].output !== recording.output) fail(id, 'prints something else when it is recorded')
  const trace: ExecutionTrace = { source: createHash('sha256').update(JSON.stringify(example.files)).digest('hex').slice(0, 12), output: alone.runs[0].output, events: recording.events }
  const broken = validateTrace(trace, example.files)
  broken.forEach((p) => fail(id, p))
  if (broken.length) continue
  const wrong = compare(trace.events, recording)
  if (wrong) { fail(id, wrong); continue }
  comeBack(createTimeline(trace)).forEach((p) => fail(id, p))
  const disorder = lineOrder(trace.events, plain.get(`${id}/lines`)!.runs[0].events)
  if (disorder) fail(id, disorder)
  const { planted, missed } = plantMistakes(trace, example, recording)
  missed.forEach((m) => fail(id, `the check did not notice ${m}`))
  checkWriting(id, example, trace)
  const file = path.join(root, `content/visualizer/recorded/${id}.json`)
  const text = `{"source":${JSON.stringify(trace.source)},"output":${JSON.stringify(trace.output)},"events":[\n${trace.events.map((e) => JSON.stringify(e)).join(',\n')}\n]}\n`
  if (write) { if (!problems.some((p) => p.startsWith(id))) writeFileSync(file, text) } else if (!existsSync(file) || readFileSync(file, 'utf8') !== text) fail(id, 'the recorded trace is out of date, run "npm run traces -- --write"')
  total.events += trace.events.length
  total.states += recording.snapshots.length
  total.planted += planted
  console.log(`${id}: ${trace.events.length} events, ${recording.snapshots.length} states equal to JDK 8, ${planted} planted mistakes found`)
}
for (const p of problems) console.error(`FAIL ${p}`)
console.log(`${recordings.size} programs recorded on JDK 8, ${total.events} events, ${total.states} states compared, ${total.planted} planted mistakes, ${problems.length} failures`)
process.exit(problems.length ? 1 : 0)
