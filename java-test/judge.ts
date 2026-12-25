import type { Diagnostic, RunResult } from '../src/java/runner.ts'

export interface Expected { stdout?: string; error?: string; neverEnds?: boolean; compileErrors?: string }
export interface Check { name: string; files: Record<string, string>; stdin: string; expected: Expected }

/** The exception line and the calls inside the program's own files. Java's library line numbers are not compared. */
export const ownError = (stderr: string, files: Record<string, string>) =>
  stderr.split('\n').filter((l) => /^(Exception|Caused by)/.test(l) || Object.keys(files).some((f) => l.includes(`(${f}:`))).join('\n')

export function judge(check: Check, diagnostics: Diagnostic[], run?: RunResult) {
  const { expected, files } = check
  const errors = diagnostics.filter((d) => d.error).map((d) => `${d.file}:${d.line}: ${d.message.split('\n')[0]}`).join('\n')
  if (expected.compileErrors || !run) return { pass: !run && errors === expected.compileErrors, want: expected.compileErrors ?? expected.stdout ?? '', got: errors }
  const want = expected.stdout + (expected.error ?? '') + (expected.neverEnds ? '[never ends]' : '')
  const got = run.stdout + ownError(run.stderr, files) + (run.end === 'timeout' ? '[never ends]' : '')
  return { pass: want === got, want, got }
}
