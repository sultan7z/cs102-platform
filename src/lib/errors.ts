import type { Outcome } from '../java/check.ts'
import type { Attempt } from './store.ts'

/** Kinds of mistakes. A kind is saved only when Java itself says so. Otherwise it is "unknown". */
export const ERRORS = {
  compile: 'Did not compile',
  signature: 'Method header does not match the task',
  constructor: 'Constructor',
  inheritance: 'Inheritance',
  override: 'Overriding',
  cast: 'Cast',
  collection: 'Use of a collection',
  exception: 'Exception handling',
  runtime: 'Crashed while running',
  edge: 'Special case',
  output: 'Output or its format',
  logic: 'Logic',
  concept: 'Concept',
  unknown: 'Unknown',
} as const
export type ErrorKind = keyof typeof ERRORS

/** Codes of javac 8, the same ones that content/compile-errors.ts explains. */
const COMPILE: [RegExp, ErrorKind][] = [
  [/^(method\.does\.not\.override|override\.)/, 'override'],
  [/^(does\.not\.override\.abstract|abstract\.cant|cant\.inherit|intf\.expected|no\.intf\.expected)/, 'inheritance'],
  [/^call\.must\.be\.first/, 'constructor'],
  [/^(unreported\.exception|except\.|try\.without|catch\.without)/, 'exception'],
]
const RUNTIME: [RegExp, ErrorKind][] = [
  [/^ClassCastException$/, 'cast'],
  [/^(ConcurrentModification|NoSuchElement|InputMismatch|UnsupportedOperation|IllegalState)Exception$/, 'collection'],
]
const find = (list: [RegExp, ErrorKind][], text: string) => list.find(([pattern]) => pattern.test(text))?.[1]

/** Letters and digits only. Two outputs that agree here differ only in how they are written. */
const core = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')

/** What went wrong in a run of the tests. Only facts from javac, the exception or the output, never a guess about the student. */
export function errorOf(outcome: Outcome): ErrorKind | undefined {
  if (outcome.kind === 'compile') {
    const [first] = outcome.errors
    if (!first) return 'unknown'
    const code = first.code.replace('compiler.err.', '')
    if (/^cant\.apply/.test(code) && /\bconstructors?\b/.test(first.message)) return 'constructor'
    // Only the tests do not compile, so the code is valid but has another name, parameter or return type than the task asks for.
    if (outcome.errors.every((e) => e.file === 'Tests.java')) return 'signature'
    return find(COMPILE, code) ?? 'compile'
  }
  if (outcome.kind !== 'tests') return undefined
  const failed = outcome.tests.filter((t) => !t.pass)
  if (!failed.length) return undefined
  const crash = failed.find((t) => t.run.end === 'exception')
  if (crash) return find(RUNTIME, /^Exception in thread "main" (?:[\w$]+\.)*([\w$]+)/m.exec(crash.run.stderr)?.[1] ?? '') ?? 'runtime'
  if (failed.some((t) => t.run.end === 'timeout')) return 'logic'
  if (failed.every((t) => core(t.expected) === core(t.run.stdout))) return 'output'
  return failed.length <= outcome.tests.length / 2 ? 'edge' : 'logic'
}

/** For answers without a program, and for old answers. A wrong line in "find the bug" does not say why, so it stays unknown. */
export function kindOfError(a: Attempt): ErrorKind | undefined {
  if (a.correct || a.kind === 'lesson') return undefined
  if (a.error !== undefined) return a.error in ERRORS ? a.error as ErrorKind : 'unknown'
  return a.kind === 'question' ? 'concept' : a.kind === 'trace' ? 'output' : 'unknown'
}
