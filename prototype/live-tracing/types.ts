import type { Files } from '../../content/types.ts'
import type { ExecutionEvent, ExecutionTrace } from '../../content/visualizer/types.ts'

/**
 * Where a trace comes from. A person who looks at a trace is always told which one it is.
 *   recorded      made on JDK 8 during development, compared with the memory of that run, part of the website
 *   live          reported by a program that runs in this browser now
 *   verification  the live way on a real JDK 8. Only for tests, never on a page
 */
export type TraceOrigin = 'recorded' | 'live' | 'verification'

/** The most that one trace may use. A request can ask for less. The tracer never allows more than DEFAULT_LIMITS. */
export interface ExecutionLimits {
  /** Time in Java. */
  millis: number
  events: number
  /** Calls that are open at the same time. */
  frames: number
  /** Objects and arrays that are created. */
  objects: number
  /** Elements of one array. */
  elements: number
  /** Characters of one string. */
  text: number
  /** Bytes that the program prints. */
  output: number
  /** Characters of all events together. */
  payload: number
}
export const DEFAULT_LIMITS: ExecutionLimits = { millis: 2000, events: 1500, frames: 40, objects: 50, elements: 50, text: 400, output: 4000, payload: 600_000 }

export interface TraceRequest { files: Files; main?: string; stdin?: string; limits?: Partial<ExecutionLimits> }

/**
 * Why there is no trace.
 *   compile-error  the compiler refuses the program. Its own message and place
 *   unsupported    correct Java that this way cannot show correctly yet
 *   limit          the program was stopped. `code` names the limit
 *   exception      the program ended with an exception
 *   runtime        Java did not start, did not answer or was closed
 *   cancelled      somebody stopped it
 *   invalid        the events cannot be true, or do not belong to this run. This is a mistake of the tracer
 */
export type DiagnosticKind = 'compile-error' | 'unsupported' | 'limit' | 'exception' | 'runtime' | 'cancelled' | 'invalid'
export interface TraceDiagnostic { kind: DiagnosticKind; message: string; code?: string; /** In the source as it was written. */ at?: { file: string; line: number; column?: number } }

/** Whether this program can be shown, before it runs. */
export interface TraceCapability { supported: boolean; diagnostics: TraceDiagnostic[]; timing: Timing }
export interface Timing { compileMs?: number; weaveMs?: number; prepareMs?: number; runMs?: number }
export interface Numbers { events: number; objects: number; frames: number; deepest: number; size: number; classBytes: number; wovenBytes: number }
export interface Console { stdout: string; stderr: string }

export type TraceResult = { origin: TraceOrigin; console: Console; timing: Timing; numbers?: Numbers } & (
  | { ok: true; trace: ExecutionTrace }
  /** `incomplete` is for development only. It is never a trace: the player does not get it. */
  | { ok: false; diagnostics: TraceDiagnostic[]; incomplete: readonly ExecutionEvent[] }
)

/** Everything that can give a trace. The player knows none of them, only `ExecutionTrace`. */
export interface TraceSource {
  readonly origin: TraceOrigin
  check(request: TraceRequest): Promise<TraceCapability>
  trace(request: TraceRequest): Promise<TraceResult>
}

/** A Java that can be called: CheerpJ in this browser, or a real JDK 8 in the tests. The answer of a call and the console are separate. */
export interface JavaPort { call(owner: 'Launcher' | 'Tracer' | 'Probes', method: string, ...args: (string | number)[]): Promise<Console & { value: string }> }
