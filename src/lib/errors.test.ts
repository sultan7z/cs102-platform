import { describe, expect, it } from 'vitest'
import type { Outcome, TestResult } from '../java/check.ts'
import type { Diagnostic, RunResult } from '../java/runner.ts'
import { errorOf, ERRORS, kindOfError } from './errors.ts'

const compile = (code: string, message = '', file = 'Main.java'): Outcome => ({ kind: 'compile', errors: [{ error: true, file, line: 1, column: 1, code: `compiler.err.${code}`, message } satisfies Diagnostic] })
const test = (pass: boolean, run: Partial<RunResult> = {}, expected = '5\n'): TestResult => ({ name: 'n', code: '', expected, pass, run: { stdout: '6\n', stderr: '', end: 'ok', ...run } })
const tests = (...all: TestResult[]): Outcome => ({ kind: 'tests', tests: all })
const crash = (name: string) => test(false, { end: 'exception', stderr: `my message about IOException\nException in thread "main" ${name}: text\n\tat Main.main(Main.java:4)\n` })

describe('kind of mistake', () => {
  it.each<[string, Outcome, keyof typeof ERRORS]>([
    ['a missing semicolon', compile('expected'), 'compile'],
    ['@Override without a method to override', compile('method.does.not.override.superclass'), 'override'],
    ['weaker access', compile('override.weaker.access'), 'override'],
    ['a missing abstract method', compile('does.not.override.abstract'), 'inheritance'],
    ['a missing super(...)', compile('cant.apply.symbol', 'constructor Shape in class Shape cannot be applied to given types;'), 'constructor'],
    ['a wrong call of an own method', compile('cant.apply.symbol', 'method add in class Main cannot be applied to given types;'), 'compile'],
    ['a method that only the tests miss', compile('cant.resolve.location.args', '', 'Tests.java'), 'signature'],
    ['a checked exception', compile('unreported.exception.need.to.catch.or.throw'), 'exception'],
    ['a bad cast', tests(crash('java.lang.ClassCastException')), 'cast'],
    ['removing in a for-each loop', tests(crash('java.util.ConcurrentModificationException')), 'collection'],
    ['null', tests(test(true), crash('java.lang.NullPointerException')), 'runtime'],
    ['an endless loop', tests(test(false, { end: 'timeout' })), 'logic'],
    ['another format', tests(test(false, { stdout: 'total 5' }, 'Total: 5\n')), 'output'],
    ['one special case', tests(test(true), test(true), test(false)), 'edge'],
    ['most tests', tests(test(true), test(false), test(false)), 'logic'],
  ])('%s', (_, outcome, kind) => expect(errorOf(outcome)).toBe(kind))
  it('is nothing when all tests pass, or when Java failed', () => {
    expect(errorOf(tests(test(true)))).toBeUndefined()
    expect(errorOf({ kind: 'broken', reason: 'network', message: '' })).toBeUndefined()
  })
})

describe('answers without a saved kind', () => {
  const wrong = { at: 0, topic: 'arrays-2d', item: 'x', correct: false } as const
  it('get one only where it is certain', () => {
    expect(kindOfError({ ...wrong, kind: 'question' })).toBe('concept')
    expect(kindOfError({ ...wrong, kind: 'trace' })).toBe('output')
    expect(kindOfError({ ...wrong, kind: 'bug' })).toBe('unknown')
    expect(kindOfError({ ...wrong, kind: 'problem' })).toBe('unknown')
    expect(kindOfError({ ...wrong, kind: 'problem', error: 'kind of a newer version' })).toBe('unknown')
    expect(kindOfError({ ...wrong, kind: 'question', correct: true })).toBeUndefined()
  })
})
