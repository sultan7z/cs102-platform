import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { topics } from '../../content/index.ts'
import { itemsOf, problemFacts } from '../lib/content.ts'
import { summary } from '../lib/exam.ts'
import type { Exam } from '../lib/store.ts'
import { passed } from './check.ts'
import { COMPILE_LIMIT_MS, HARD_STOP_MS, START_LIMIT_MS } from './runner.ts'

const F = '\u0001'
const quiet = () => {}
const topic = topics[0]
const [problem, second] = topic.problems
const expected = problemFacts(topic.id, problem.id).tests
type Message = { id: number; method: string; args: (string | number)[] }
type Answer = { value?: string; error?: string; print?: string; stderr?: string } | 'silent'

/** Stands in for the iframe with CheerpJ. `answer` decides what a call gets, `start` what the frame says first. */
let answer: (m: Message, frame: number) => Answer
let start: object | 'silent'
let frames: number
const warm = new Set<number>()
const OK = `ok${F}${F}${F}`
const works = ({ method, args }: Message): Answer => {
  if (method === 'compile') return { value: '' }
  const test = /^Test(\d+)$/.exec(String(args[0]))
  return { value: OK, print: test ? expected[+test[1] - 1] : '' }
}
/** The warm-up is a program of its own. Failures start after it. */
const after = (then: (m: Message, frame: number) => Answer) => (m: Message, frame: number) => (warm.has(frame) ? then(m, frame) : (m.method === 'run' && warm.add(frame), works(m)))

let browser: { onLine: boolean }
beforeEach(() => {
  vi.useFakeTimers()
  vi.resetModules()
  frames = 0
  warm.clear()
  start = { type: 'ready' }
  answer = works
  browser = { onLine: true }
  const listeners = new Set<(e: object) => void>()
  const send = (source: object, data: object) => queueMicrotask(() => listeners.forEach((l) => l({ source, data })))
  vi.stubGlobal('navigator', browser)
  vi.stubGlobal('location', { origin: 'http://app' })
  vi.stubGlobal('window', { addEventListener: (_: string, l: (e: object) => void) => listeners.add(l), removeEventListener: (_: string, l: (e: object) => void) => listeners.delete(l) })
  vi.stubGlobal('document', {
    baseURI: 'http://app/',
    body: { append: (frame: { contentWindow: object }) => { if (start !== 'silent') send(frame.contentWindow, start) } },
    createElement: () => {
      const number = ++frames
      const contentWindow = {
        postMessage: (m: Message) => {
          const a = answer(m, number)
          if (a === 'silent') return
          if (a.print) send(contentWindow, { type: 'output', stream: 1, text: a.print })
          if (a.stderr) send(contentWindow, { type: 'output', stream: 2, text: a.stderr })
          send(contentWindow, { id: m.id, value: a.value, error: a.error })
        },
      }
      return { contentWindow, remove: quiet }
    },
  })
})
afterEach(async () => { await vi.runAllTimersAsync(); vi.useRealTimers(); vi.unstubAllGlobals() })

/** A fresh copy of the modules, so that every test starts without Java. */
const fresh = async () => ({ ...await import('./check.ts'), ...await import('./grade.ts'), ...await import('../lib/store.ts'), service: await import('./service.ts') })
const settle = async <V>(work: Promise<V>, ms = 0) => { await vi.advanceTimersByTimeAsync(ms); return work }
const test = async (ms = 0) => { const { runTests } = await fresh(); return settle(runTests(problem.solution, problem, expected, quiet), ms) }

describe('results that belong to the student', () => {
  it('right code passes', async () => expect(passed(await test(), problem)).toBe(true))
  it('a compilation error', async () => {
    answer = after((m) => (m.method === 'compile' ? { value: ['ERROR', 'Main.java', 3, 5, 'compiler.err.expected', "';' expected"].join(F) } : works(m)))
    expect(await test()).toMatchObject({ kind: 'compile', errors: [{ file: 'Main.java', line: 3 }] })
  })
  it('an exception of the program', async () => {
    answer = after((m) => (m.method === 'run' ? { value: `exception${F}Main.java${F}4${F}`, stderr: 'Exception in thread "main" java.lang.NullPointerException\n\tat Main.main(Main.java:4)\n' } : works(m)))
    const outcome = await test()
    expect(outcome.kind).toBe('tests')
    expect(passed(outcome, problem)).toBe(false)
  })
  it('a class of the student that could not be initialised', async () => {
    answer = after((m) => (m.method === 'run' ? { value: `exception${F}${F}${F}`, stderr: 'Exception in thread "main" java.lang.NoClassDefFoundError: Could not initialize class Shape\n' } : works(m)))
    expect((await test()).kind).toBe('tests')
  })
  it('a confirmed timeout', async () => {
    answer = after((m) => (m.method === 'run' ? { value: `timeout${F}Main.java${F}7${F}` } : works(m)))
    expect(await test()).toMatchObject({ kind: 'tests', tests: problem.tests.map(() => ({ pass: false, run: { end: 'timeout' } })) })
  })
})

describe('failures of Java', () => {
  it('no connection', async () => {
    browser.onLine = false
    expect(await test()).toMatchObject({ kind: 'broken', reason: 'offline' })
  })
  it('the download failed', async () => {
    start = { type: 'fatal', message: 'cheerpjInit is not defined' }
    expect(await test()).toMatchObject({ kind: 'broken', reason: 'network' })
  })
  it('the download never ends', async () => {
    start = 'silent'
    expect(await test(START_LIMIT_MS)).toMatchObject({ kind: 'broken', reason: 'network' })
  })
  it('Java did not start', async () => {
    start = { type: 'fatal', message: 'Out of memory' }
    expect(await test()).toMatchObject({ kind: 'broken', reason: 'start', message: 'Out of memory' })
  })
  it('Java is lost while the program runs', async () => {
    answer = after((m) => (m.args[0] === 'Test2' ? 'silent' : works(m)))
    expect(await test(HARD_STOP_MS)).toMatchObject({ kind: 'broken', reason: 'lost' })
  })
  it('Java is lost while it compiles', async () => {
    answer = after((m) => (m.method === 'compile' ? 'silent' : works(m)))
    expect(await test(COMPILE_LIMIT_MS)).toMatchObject({ kind: 'broken', reason: 'lost' })
  })
  it('the connection is lost while the program runs', async () => {
    answer = after((m) => { if (m.method === 'compile') return works(m); browser.onLine = false; return 'silent' })
    expect(await test(HARD_STOP_MS)).toMatchObject({ kind: 'broken', reason: 'offline' })
  })
  it('an error of Java itself', async () => {
    answer = after((m) => (m.method === 'run' ? { error: 'TypeError: x is undefined' } : works(m)))
    expect(await test()).toMatchObject({ kind: 'broken', reason: 'internal', message: 'TypeError: x is undefined' })
  })
  it('a missing part of the runtime, reported as an exception', async () => {
    answer = after((m) => (m.method === 'run' ? { value: `exception${F}${F}${F}`, stderr: 'my own message\nException in thread "main" java.lang.NoClassDefFoundError: java/util/Scanner\n' } : works(m)))
    expect(await test()).toMatchObject({ kind: 'broken', reason: 'internal' })
  })
  it('the next run works again', async () => {
    const { runTests, runMain } = await fresh()
    answer = after((m, frame) => (frame === 1 && m.method === 'run' ? 'silent' : works(m)))
    expect(await settle(runMain(problem.solution, '', quiet), HARD_STOP_MS)).toMatchObject({ kind: 'broken', reason: 'lost' })
    expect(passed(await settle(runTests(problem.solution, problem, expected, quiet)), problem)).toBe(true)
  })
  it('a run that waits goes on when Java is started again by hand', async () => {
    const { runTests, service } = await fresh()
    start = 'silent'
    const waiting = runTests(problem.solution, problem, expected, quiet)
    await vi.advanceTimersByTimeAsync(70_000)
    start = { type: 'ready' }
    service.preload(true)
    expect(passed(await settle(waiting), problem)).toBe(true)
  })
})

describe('grading the code of an exam', () => {
  const exam: Exam = {
    id: 'quiz-1-5', preset: 'quiz-1', startedAt: 5, finishedAt: 9, minutes: 20,
    items: [
      { kind: 'question', topic: topic.id, item: itemsOf(topic)[0].item.id, points: 1, answer: '0', score: 1 },
      { kind: 'problem', topic: topic.id, item: problem.id, points: 4, files: problem.solution },
      { kind: 'problem', topic: topic.id, item: second.id, points: 4, files: second.solution },
    ],
  }
  const never = after((m) => (m.method === 'run' ? 'silent' : works(m)))
  it('a lost Java gives no grade and no answer, and a second try grades it', async () => {
    const { gradeCode, saveExam, getState } = await fresh()
    saveExam(exam)
    answer = never
    expect(await settle(gradeCode(exam.id, quiet), 2 * HARD_STOP_MS)).toMatchObject({ reason: 'lost' })
    expect(getState()).toMatchObject({ attempts: [], exams: [exam] })
    expect(summary(getState().exams[0])).toMatchObject({ score: 1, points: 1, ungraded: 2 })
    const facts = [expected, problemFacts(topic.id, second.id).tests]
    let at = -1
    answer = after((m) => {
      if (m.method === 'compile') { at++; return { value: '' } }
      return { value: OK, print: facts[at][+String(m.args[0]).slice(4) - 1] }
    })
    expect(await settle(gradeCode(exam.id, quiet))).toBeUndefined()
    expect(getState().exams[0].items.map((i) => i.score)).toEqual([1, 4, 4])
    expect(getState().attempts).toMatchObject([{ item: problem.id, correct: true }, { item: second.id, correct: true }])
  })
  it('goes on with the next code after a crash', async () => {
    const { gradeCode, saveExam, getState } = await fresh()
    saveExam(exam)
    let compiled = 0
    answer = after((m) => { if (m.method === 'compile') { compiled++; return { value: '' } } return compiled === 1 ? 'silent' : { value: `exception${F}${F}${F}`, stderr: 'Exception in thread "main" java.lang.NullPointerException\n' } })
    expect(await settle(gradeCode(exam.id, quiet), HARD_STOP_MS)).toMatchObject({ reason: 'lost' })
    expect(getState().exams[0].items.map((i) => i.score)).toEqual([1, undefined, 0])
    expect(getState().attempts).toMatchObject([{ item: second.id, correct: false }])
  })
  it('stops when there is no connection', async () => {
    const { gradeCode, saveExam, getState } = await fresh()
    browser.onLine = false
    saveExam(exam)
    expect(await settle(gradeCode(exam.id, quiet))).toMatchObject({ reason: 'offline' })
    expect(getState()).toMatchObject({ attempts: [], exams: [exam] })
  })
})
