/**
 * Records and proves the traces of the visualizer. `npm run traces` checks, `npm run traces -- --write` also saves. Ids limit the run.
 * Each program runs twice on a real JDK 8: alone, and under the debugger interface. The second run gives the events and,
 * read separately from the stopped machine, the memory after them. Here the engine of the app replays the events,
 * and every state must be equal to that memory.
 */
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { entries } from '../content/visualizer/catalog.ts'
import type { ExecutionTrace, VisualExample } from '../content/visualizer/types.ts'
import type { Text } from '../content/types.ts'
import { createTimeline } from '../src/visualizer/engine.ts'
import { answer, locate } from '../src/visualizer/questions.ts'
import { comeBack, validateTrace } from '../src/visualizer/validate.ts'
import { runOnJdk8 } from './jdk.ts'
import { buildRecorder, compare, lineOrder, plantMistakes, record, type Recording } from './trace-check.ts'

const write = process.argv.includes('--write')
const only = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const root = path.join(import.meta.dirname, '..')
const chosen = entries.filter((e) => !only.length || only.includes(e.id))
const problems: string[] = []
const fail = (id: string, text: string) => void problems.push(`${id}: ${text}`)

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
