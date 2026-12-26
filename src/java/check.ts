import { testsFile } from '../../content/snippets.ts'
import type { Files, Problem } from '../../content/types.ts'
import { clock } from '../lib/clock.ts'
import { compareOutput } from '../lib/progress.ts'
import type { Diagnostic, FailureReason, JavaFailure, JavaRunner, RunResult } from './runner.ts'
import { withJava } from './service.ts'

export interface TestResult { name: string; code: string; expected: string; pass: boolean; run: RunResult }
/** `broken` means that Java failed. It says nothing about the code, so it is never an answer. */
export type Broken = { kind: 'broken'; reason: FailureReason; message: string }
export type Outcome =
  | { kind: 'compile'; errors: Diagnostic[] }
  | { kind: 'main'; run: RunResult }
  | { kind: 'tests'; tests: TestResult[] }
  | Broken

export const MAIN = /\bvoid\s+main\s*\(/

/** Text for the student about what happens now. The numbers go into its placeholders. */
export type OnStage = (text: string, vars?: Record<string, number>) => void

const session = async (work: (java: JavaRunner) => Promise<Outcome>): Promise<Outcome> => {
  clock.wait()
  try { return await withJava(work) } catch (e) {
    const { reason, message } = e as JavaFailure
    return { kind: 'broken', reason, message }
  } finally { clock.go() }
}

const errorsIn = async (java: JavaRunner, files: Files) => (await java.compile(files)).filter((d) => d.error)

export const runMain = (files: Files, stdin: string, onStage: OnStage) => session(async (java) => {
  onStage('Compiling')
  const errors = await errorsIn(java, files)
  if (errors.length) return { kind: 'compile', errors }
  onStage('Running')
  const file = Object.keys(files).find((name) => MAIN.test(files[name])) ?? 'Main.java'
  return { kind: 'main', run: await java.run(file.replace('.java', ''), stdin) }
})

export const runTests = (files: Files, problem: Problem, expected: string[], onStage: OnStage) => session(async (java) => {
  onStage('Compiling')
  const all = await errorsIn(java, { ...files, 'Tests.java': testsFile(problem.tests) })
  const own = all.filter((d) => d.file !== 'Tests.java')
  if (all.length) return { kind: 'compile', errors: own.length ? own : all }
  const tests: TestResult[] = []
  for (const [i, test] of problem.tests.entries()) {
    onStage('Running test {at} of {total}', { at: i + 1, total: problem.tests.length })
    const result = await java.run(`Test${i + 1}`, test.stdin)
    const pass = (result.end === 'ok' || result.end === 'exit') && !result.cut && compareOutput(expected[i], result.stdout).correct
    tests.push({ name: test.name, code: test.code, expected: expected[i], pass, run: result })
  }
  return { kind: 'tests', tests }
})

export const passed = (o: Outcome | undefined, problem: Problem) => o?.kind === 'tests' && o.tests.length === problem.tests.length && o.tests.every((t) => t.pass)

const bare = (files: Files) => Object.values(files).join('\n').replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '').replace(/\s+/g, '')

/** True when real code was added or changed, not only spaces or comments. */
export function changed(starter: Files, files: Files) {
  const from = bare(starter)
  const to = bare(files)
  let a = 0
  while (a < to.length && from[a] === to[a]) a++
  let b = 0
  while (b < to.length - a && b < from.length - a && from[from.length - 1 - b] === to[to.length - 1 - b]) b++
  return Math.max(to.length, from.length) - a - b >= 6
}

export const fingerprint = (files: Files) => {
  let hash = 5381
  for (const char of bare(files)) hash = (hash * 33 + char.charCodeAt(0)) >>> 0
  return hash.toString(36)
}
