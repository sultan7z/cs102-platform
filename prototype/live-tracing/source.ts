import type { Files } from '../../content/types.ts'
import type { ExecutionEvent, ExecutionTrace } from '../../content/visualizer/types.ts'
import { createTimeline } from '../../src/visualizer/engine.ts'
import { reachable } from '../../src/visualizer/memory.ts'
import { comeBack, validateTrace } from '../../src/visualizer/validate.ts'
import { DEFAULT_LIMITS, type Console, type ExecutionLimits, type JavaPort, type Numbers, type TraceCapability, type TraceDiagnostic, type TraceOrigin, type TraceResult, type TraceSource } from './types.ts'

const FIELD = '\u0001'
const RECORD = '\u0002'
export const pack = (files: Files) => Object.entries(files).map(([name, text]) => name + FIELD + text).join(RECORD)

/** The order in which the tracer reads the limits. */
const ORDER = ['millis', 'events', 'frames', 'objects', 'elements', 'text', 'output', 'payload'] as const satisfies (keyof ExecutionLimits)[]

const REACHED: Record<keyof ExecutionLimits, string> = {
  millis: 'The program needs more time than a trace may take.',
  events: 'The program has more steps than a trace can show. It may never end.',
  frames: 'Too many calls are open at the same time. The recursion may never end.',
  objects: 'The program creates more objects than a trace can show.',
  elements: 'An array is longer than a trace can show.',
  text: 'A string is longer than a trace can show.',
  output: 'The program prints more than a trace can show.',
  payload: 'The trace is larger than the page may receive.',
}

interface Prepared { state: 'ready' | 'compile-error' | 'unsupported' | 'internal'; problems: { code: string; message: string; file: string; line: number; column: number }[]; compileMs: number; weaveMs: number; classBytes: number; wovenBytes: number }
interface Ran { run: number; end: 'ok' | 'exit' | 'exception' | 'timeout' | 'limit' | 'internal' | 'not-ready'; limit: string | null; file: string; line: number; numbers: Omit<Numbers, 'classBytes' | 'wovenBytes'>; events: ExecutionEvent[] }

const message = (e: unknown) => (e instanceof Error ? e.message : String(e))
const invalid = (text: string): TraceDiagnostic => ({ kind: 'invalid', message: text })
/** Marks an error of a port: Java itself failed, or somebody stopped it. */
export class PortError extends Error {
  readonly kind: 'runtime' | 'cancelled'
  constructor(kind: 'runtime' | 'cancelled', text: string) { super(text); this.kind = kind }
}
const portDiagnostic = (e: unknown): TraceDiagnostic => ({ kind: e instanceof PortError ? e.kind : 'runtime', message: message(e) })

async function fingerprint(files: Files) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(files)))
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 12)
}

/** An event can only happen to an object that the program can still reach. If the picture says it is lost, the picture is wrong. */
function lostButUsed(events: readonly ExecutionEvent[]): string[] {
  const timeline = createTimeline({ events })
  return events.flatMap((e, i) => {
    const id = e.kind === 'field-write' || e.kind === 'field-init' || e.kind === 'element-write' || e.kind === 'constructor-enter' ? e.id : e.kind === 'method-call' ? e.receiver?.id : undefined
    return id && !reachable(timeline.at(i - 1)).has(id) ? [`event ${i}: ${id} is used, but nothing leads to it`] : []
  })
}

/**
 * Turns the answer of one run into a trace, or into the reason why there is none. Nothing is repaired or filled in.
 * The console came another way than the events, so the two are compared here too.
 */
export function readRun(text: string, run: number, files: Files, console: Console, source: string): { trace: ExecutionTrace; numbers: Ran['numbers'] } | { diagnostics: TraceDiagnostic[]; incomplete: ExecutionEvent[]; numbers?: Ran['numbers'] } {
  let ran: Ran
  try {
    ran = JSON.parse(text) as Ran
  } catch {
    return { diagnostics: [invalid(`The answer of the tracer cannot be read: ${text.slice(0, 200)}`)], incomplete: [] }
  }
  if (ran?.run !== run) return { diagnostics: [invalid(`The events belong to run ${ran?.run}, not to run ${run}`)], incomplete: [] }
  const { events, numbers, end } = ran
  if (!Array.isArray(events) || numbers?.events !== events.length) return { diagnostics: [invalid('The number of events is not the number that Java counted')], incomplete: [] }
  const stopped = (d: TraceDiagnostic) => ({ diagnostics: [d], incomplete: events, numbers })
  const at = ran.file && ran.line ? { file: ran.file, line: ran.line } : undefined
  const limit = end === 'timeout' ? 'millis' : ran.limit as keyof ExecutionLimits
  if (end === 'timeout' || end === 'limit') return stopped({ kind: 'limit', code: limit, message: REACHED[limit], at })
  if (end === 'exception') return stopped({ kind: 'exception', message: console.stderr.split('\n')[0].replace('Exception in thread "main" ', ''), at })
  if (end !== 'ok') return stopped(invalid(`The run ended with "${end}" ${ran.limit ?? ''}`))
  const trace: ExecutionTrace = { source, output: console.stdout, events }
  const problems = validateTrace(trace, files)
  if (!problems.length) problems.push(...comeBack(createTimeline(trace)), ...lostButUsed(events))
  return problems.length ? { diagnostics: problems.map(invalid), incomplete: events, numbers } : { trace, numbers }
}

/** The live way, for any Java that can be called. One request after the other, because Java holds one prepared program. */
export function createLiveSource(java: JavaPort, origin: TraceOrigin = 'live'): TraceSource {
  let queue: Promise<unknown> = Promise.resolve()
  let runs = 0
  const alone = <T>(work: () => Promise<T>): Promise<T> => {
    const next = queue.then(work)
    queue = next.catch(() => {})
    return next
  }

  async function prepare(files: Files): Promise<TraceCapability & { sizes?: Pick<Numbers, 'classBytes' | 'wovenBytes'> }> {
    const start = performance.now()
    let value: string
    try {
      ({ value } = await java.call('Tracer', 'prepare', pack(files)))
    } catch (e) {
      return { supported: false, diagnostics: [portDiagnostic(e)], timing: {} }
    }
    const prepareMs = performance.now() - start
    let p: Prepared
    try {
      p = JSON.parse(value) as Prepared
    } catch {
      return { supported: false, diagnostics: [invalid(`The answer of the tracer cannot be read: ${value.slice(0, 200)}`)], timing: { prepareMs } }
    }
    const kind = p.state === 'compile-error' || p.state === 'unsupported' ? p.state : 'invalid'
    return {
      supported: p.state === 'ready',
      diagnostics: p.problems.map((x) => ({ kind, code: x.code, message: x.message, at: x.line ? { file: x.file, line: x.line, column: x.column || undefined } : undefined })),
      timing: { compileMs: p.compileMs, weaveMs: p.weaveMs, prepareMs },
      sizes: { classBytes: p.classBytes, wovenBytes: p.wovenBytes },
    }
  }

  return {
    origin,
    check: ({ files }) => alone(async () => {
      const { supported, diagnostics, timing } = await prepare(files)
      return { supported, diagnostics, timing }
    }),
    trace: ({ files, main = 'Main', stdin = '', limits }) => alone(async (): Promise<TraceResult> => {
      const ready = await prepare(files)
      const base = { origin, console: { stdout: '', stderr: '' }, timing: ready.timing }
      if (!ready.supported) return { ...base, ok: false, diagnostics: ready.diagnostics, incomplete: [] }
      const run = ++runs
      const wanted = { ...DEFAULT_LIMITS, ...limits }
      const start = performance.now()
      try {
        const { value, ...console } = await java.call('Tracer', 'run', run, main, stdin, ORDER.map((k) => wanted[k]).join())
        const timing = { ...ready.timing, runMs: performance.now() - start }
        const read = readRun(value, run, files, console, await fingerprint(files))
        const numbers = read.numbers && { ...read.numbers, ...ready.sizes! }
        return 'trace' in read ? { ...base, console, timing, numbers, ok: true, trace: read.trace } : { ...base, console, timing, numbers, ok: false, diagnostics: read.diagnostics, incomplete: read.incomplete }
      } catch (e) {
        return { ...base, ok: false, diagnostics: [portDiagnostic(e)], incomplete: [] }
      }
    }),
  }
}

export interface OriginalRun extends Console { end: string; errors: string[]; compileMs: number; runMs: number }
/** The program without any report in it, exactly as the app runs it for exercises. */
export async function runOriginal(java: JavaPort, files: Files, stdin = ''): Promise<OriginalRun> {
  const start = performance.now()
  const errors = (await java.call('Launcher', 'compile', pack(files))).value.split(RECORD).filter((r) => r.startsWith('ERROR')).map((r) => { const [, file, line, , , text] = r.split(FIELD); return `${file}:${line}: ${text}` })
  const compileMs = performance.now() - start
  if (errors.length) return { stdout: '', stderr: '', end: 'compile-error', errors, compileMs, runMs: 0 }
  const begin = performance.now()
  const { value, stdout, stderr } = await java.call('Launcher', 'run', 'Main', stdin, 5000, 1000)
  return { stdout, stderr, end: value.split(FIELD)[0], errors, compileMs, runMs: performance.now() - begin }
}
