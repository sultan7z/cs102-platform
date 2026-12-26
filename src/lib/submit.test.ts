import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Broken, Outcome } from '../java/check.ts'
import { gradeCode } from '../java/grade.ts'
import { alone, learningEvents } from './evidence.ts'
import { endsAt, summary } from './exam.ts'
import { learn } from './learn.ts'
import { record } from './record.ts'
import { exportProgress, getState, importProgress, openStore, saveDraft, saveExam, type Draft, type Exam, type ExamItem } from './store.ts'
import { keepExamHelp, submitExam } from './submit.ts'

const { fake } = await vi.hoisted(() => import('./idb.fixture.ts'))
vi.mock('idb', () => ({ openDB: async () => fake.db }))
/** What Java says next. Without an entry every test passes. */
const java = vi.hoisted(() => ({ answers: [] as ('offline' | 'lost' | 'wrong' | 'right')[], meanwhile: undefined as (() => Promise<void>) | undefined }))
vi.mock('../java/check.ts', () => ({
  runTests: async (_: unknown, problem: { tests: unknown[] }): Promise<Outcome> => {
    await java.meanwhile?.()
    const answer = java.answers.shift() ?? 'right'
    if (answer === 'offline' || answer === 'lost') return { kind: 'broken', reason: answer, message: '' } as Broken
    return { kind: 'tests', tests: problem.tests.map(() => ({ pass: answer === 'right', expected: 'a', run: { stdout: 'b', stderr: '', end: 'ok' } })) } as Outcome
  },
}))

const T = 'arrays-2d'
const ID = 'quiz-1-7'
const HOUR = 3600_000
const DAY = 24 * HOUR
const NOON = Date.parse('2026-12-10T12:00:00+03:00')
const to = (time: number) => vi.setSystemTime(time)
const empty = async () => { await fake.rest(); fake.wipe(); await openStore() }

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  to(NOON - 40 * DAY)
  java.answers = []
  java.meanwhile = undefined
  await empty()
  // The app has been in use for a while, so it knows what it has seen.
  record({ kind: 'question', topic: T, item: 'q1', correct: true, given: '0' })
})
afterEach(() => { vi.useRealTimers() })

const code = (item: string): ExamItem => ({ kind: 'problem', topic: T, item, points: 4, files: { 'Main.java': item } })
/** An exam that starts one hour before noon, and ends at one. */
const start = (items = [code('p1')], more: Partial<Exam> = {}) => {
  const exam: Exam = { id: ID, preset: 'quiz-1', startedAt: NOON - HOUR, minutes: 120, items, ...more }
  saveExam(exam)
  return exam
}
const exam = () => getState().exams.find((e) => e.id === ID)!
const reload = async () => { await fake.rest(); await openStore() }
const grade = () => gradeCode(ID, () => {})
const draftOf = (item: string): Draft => getState().drafts[`${T}/${item}`] ?? { id: `${T}/${item}`, files: { 'Main.java': '' }, hints: 0, tried: [] }
/** The student opens the solution or one more hint on the page of the problem, at this time. */
const solution = (time: number, item = 'p1') => { to(time); keepExamHelp(); const d = draftOf(item); saveDraft({ ...d, seen: d.seen ?? time, looked: time }) }
const hint = (time: number, item = 'p1') => { to(time); keepExamHelp(); const d = draftOf(item); saveDraft({ ...d, hints: d.hints + 1, hinted: time }) }
const submit = (time = NOON) => { to(time); submitExam(exam()) }
const answers = (item = 'p1') => getState().attempts.filter((a) => a.exam === ID && a.item === item)
const helpOf = (item = 'p1') => learningEvents(getState().attempts).filter((e) => e.exam === ID && e.exercise.id === item).map((e) => e.help)
const learned = (now = Date.now()) => learn(getState(), now)
const independent = () => learned().mastery.topics.get(T)!.independent
/** Full marks, one answer that is dated when the exam ended, and this help. */
const expectAnswer = (help: string, item = 'p1', at = NOON) => {
  expect(exam().items.find((i) => i.item === item)).toMatchObject({ score: 4 })
  expect(helpOf(item)).toEqual([help])
  expect(answers(item)).toMatchObject([{ correct: true, at }])
}

describe('help before an exam is the help at its end, however late Java grades it', () => {
  const delays: [string, number][] = [['at once', 0], ['after 4 days', 4 * DAY], ['after 40 days', 40 * DAY]]
  it.each(delays)('a solution that was open an hour before, graded %s', async (_, delay) => {
    start()
    solution(NOON - HOUR)
    submit()
    await reload()
    to(NOON + delay)
    await grade()
    expectAnswer('solution')
    expect(summary(exam())).toMatchObject({ score: 4, points: 4, ungraded: 0 })
    expect(independent()).toBe(0)
  })
  it.each(delays)('no help before, but the solution was opened after the end, graded %s', async (_, delay) => {
    start()
    submit()
    solution(NOON + 60_000)
    await reload()
    to(NOON + 120_000 + delay)
    await grade()
    expectAnswer('none')
    expect(independent()).toBe(0.2)
  })
  it.each([[1, 'hints'], [3, 'steps']])('%i hints before are "%s" after 4 days', async (n, help) => {
    start()
    for (let i = 0; i < n; i++) hint(NOON - 2 * HOUR + i)
    submit()
    to(NOON + 4 * DAY)
    await grade()
    expectAnswer(help)
    expect(independent()).toBe(0)
  })
  it('hints that were opened after the end change nothing', async () => {
    start()
    submit()
    for (const i of [1, 2, 3]) hint(NOON + i)
    to(NOON + HOUR)
    await grade()
    expectAnswer('none')
  })
  it('more help after the end does not make the help before it worse or newer', async () => {
    start()
    solution(NOON - 26 * HOUR)
    hint(NOON - 5 * DAY)
    to(NOON)
    submit()
    solution(NOON + HOUR)
    hint(NOON + HOUR)
    hint(NOON + HOUR)
    await grade()
    expectAnswer('recent')
  })
})

describe('the end of the exam', () => {
  it('before midnight keeps its day, also when Java and a solution come after it', async () => {
    const late = Date.parse('2026-12-10T23:55:00+03:00')
    start([code('p1'), code('p2')], { startedAt: late - HOUR })
    solution(late - 600_000)
    submit(late)
    solution(late + 600_000, 'p2')
    to(late + 900_000)
    await grade()
    expectAnswer('solution', 'p1', late)
    expectAnswer('none', 'p2', late)
    expect(learned().works.get(`${T}/p2`)!.seen).toMatchObject([{ day: learningEvents(answers('p2'))[0].day, at: late }])
  })
  it('just after midnight still knows a solution from before it', async () => {
    const early = Date.parse('2026-12-11T00:10:00+03:00')
    start([code('p1')], { startedAt: early - HOUR })
    solution(early - 1200_000)
    submit(early)
    to(early + 5 * DAY)
    await grade()
    expectAnswer('solution', 'p1', early)
  })
  it('is when the time was over, for every kind of question', async () => {
    const running = start([{ kind: 'question', topic: T, item: 'q2', points: 1, answer: '0' }, code('p1'), { ...code('p2'), files: undefined }])
    await reload()
    submit(NOON + 3 * DAY)
    await grade()
    expect(exam().finishedAt).toBe(endsAt(running))
    expect(getState().attempts.filter((a) => a.exam === ID).map((a) => a.at)).toEqual([endsAt(running), endsAt(running), endsAt(running)])
    expectAnswer('none', 'p1', endsAt(running))
  })
  it('is remembered by a page of the exam that slept while another one opened a solution', async () => {
    const running = start()
    solution(NOON - 20 * DAY)
    solution(NOON)
    solution(endsAt(running) + HOUR)
    to(NOON + DAY)
    submitExam(running)
    await grade()
    expectAnswer('solution', 'p1', endsAt(running))
  })
  it('counts when the app was closed: a solution opened later is not help, an earlier one is', async () => {
    const running = start([code('p1'), code('p2'), code('p3')])
    solution(NOON - 20 * DAY, 'p2')
    solution(NOON, 'p2')
    await reload()
    solution(endsAt(running) + HOUR)
    solution(endsAt(running) + HOUR, 'p2')
    hint(endsAt(running) + HOUR, 'p3')
    await reload()
    submit(NOON + 4 * DAY)
    await grade()
    expectAnswer('none', 'p1', endsAt(running))
    expectAnswer('solution', 'p2', endsAt(running))
    expectAnswer('none', 'p3', endsAt(running))
  })
})

describe('waiting for Java', () => {
  it('keeps everything without a connection, over restarts and many failures', async () => {
    start([code('p1'), code('p2')])
    solution(NOON - HOUR)
    submit()
    solution(NOON + HOUR, 'p2')
    for (const [i, answer] of (['offline', 'offline', 'lost'] as const).entries()) {
      to(NOON + (i + 1) * DAY)
      java.answers = [answer, 'lost']
      await reload()
      expect(await grade()).toMatchObject({ kind: 'broken' })
      expect(exam().items.map((x) => x.score)).toEqual([undefined, undefined])
      expect(answers()).toEqual([])
    }
    await reload()
    java.answers = []
    to(NOON + 9 * DAY)
    expect(await grade()).toBeUndefined()
    expectAnswer('solution')
    expectAnswer('none', 'p2')
  })
  it('grades each problem with its own help', async () => {
    start([code('p1'), code('p2'), code('p3'), code('p4'), code('p5')])
    solution(NOON - HOUR)
    hint(NOON - HOUR, 'p2')
    solution(NOON - 26 * HOUR, 'p3')
    solution(NOON - 30 * DAY, 'p4')
    submit()
    java.answers = ['right', 'lost', 'right', 'right', 'wrong']
    to(NOON + DAY)
    await grade()
    await reload()
    to(NOON + 6 * DAY)
    await grade()
    expect(['p1', 'p2', 'p3', 'p4', 'p5'].map((i) => helpOf(i)[0])).toEqual(['solution', 'hints', 'recent', 'none', 'none'])
    expect(answers('p5')).toMatchObject([{ correct: false, at: NOON }])
    expect(summary(exam())).toMatchObject({ score: 16, points: 20 })
  })
})

describe('no answer is saved twice', () => {
  it('when grading runs twice at the same time, or again after it', async () => {
    start([code('p1'), code('p2')])
    submit()
    await Promise.all([grade(), grade()])
    await reload()
    await grade()
    expect(getState().attempts.filter((a) => a.exam === ID)).toHaveLength(2)
    expect(getState().exams).toHaveLength(1)
  })
  it('when the exam is closed twice', async () => {
    const running = start([{ kind: 'question', topic: T, item: 'q2', points: 1, answer: '0' }, code('p1')])
    submit()
    to(NOON + 500)
    submitExam(running)
    await reload()
    expect(exam().finishedAt).toBe(NOON)
    expect(answers('q2')).toHaveLength(1)
  })
  it('when another tab was faster', async () => {
    start([code('p1'), code('p2')])
    submit()
    await fake.rest()
    // The other tab graded the first problem while Java worked here, and this tab has not heard of it.
    java.meanwhile = async () => {
      java.meanwhile = undefined
      const saved = fake.box.disk.exams.get(ID) as Exam
      fake.box.disk.exams.set(ID, { ...saved, items: saved.items.map((i, n) => (n ? i : { ...i, score: 4, detail: 'there' })) })
      fake.box.disk.attempts.set(900, { key: 900, id: 'there', at: NOON, kind: 'problem', topic: T, item: 'p1', correct: true, hints: 0, exam: ID })
    }
    await grade()
    await reload()
    expect(answers()).toMatchObject([{ id: 'there' }])
    expect(answers('p2')).toHaveLength(1)
    expect(exam().items).toMatchObject([{ detail: 'there' }, { score: 4 }])
  })
  it('when an older version saved the answer and stopped before the grade', async () => {
    start()
    submit()
    await fake.rest()
    fake.box.disk.attempts.set(900, { key: 900, id: 'old', at: NOON + 1000, kind: 'problem', topic: T, item: 'p1', correct: true, hints: 0, exam: ID })
    await reload()
    await grade()
    await reload()
    expect(answers()).toMatchObject([{ id: 'old' }])
    expect(exam().items[0].score).toBe(4)
  })
  it('and an answer is never saved without its grade', async () => {
    start()
    submit()
    await fake.rest()
    fake.box.refuse = (store) => store === 'exams'
    await grade()
    await reload()
    expect([answers(), exam().items[0].score]).toEqual([[], undefined])
    fake.box.refuse = undefined
    await grade()
    await reload()
    expectAnswer('none')
  })
  it('an old page can not open a closed exam again', async () => {
    const running = start()
    submit()
    await fake.rest()
    saveExam(running)
    await reload()
    expect(exam().finishedAt).toBe(NOON)
  })
})

/** An exam that an older version closed. It says nothing about help. */
describe('waiting exams of older versions', () => {
  const pending = (drafts: Partial<Draft>[]) => {
    start([code('p1')], { finishedAt: NOON })
    for (const d of drafts) saveDraft({ ...draftOf('p1'), ...d })
  }
  const graded = async (...drafts: Partial<Draft>[]) => {
    pending(drafts)
    await reload()
    to(NOON + 4 * DAY)
    await grade()
    expect(answers()).toMatchObject([{ correct: true }])
    return helpOf()[0]
  }
  it('use what the saved code proves', async () => expect(await graded({ seen: NOON - HOUR, looked: NOON - HOUR })).toBe('solution'))
  it('ignore a solution whose first look was after the end', async () => expect(await graded({ seen: NOON + HOUR, looked: NOON + 2 * HOUR })).toBe('none'))
  it('know hints with a time', async () => expect(await graded({ hints: 2, hinted: NOON - HOUR })).toBe('hints'))
  it('know that the only hint came after the end', async () => expect(await graded({ hints: 1, hinted: NOON + HOUR })).toBe('none'))
  it('keep a look shortly before the end, whatever came after it', async () => expect(await graded({ seen: NOON - HOUR, looked: NOON + HOUR })).toBe('solution'))
  it.each<[string, Partial<Draft>[]]>([
    ['there is no saved code', []],
    ['the solution was opened long before, and again after the end', [{ seen: NOON - 20 * DAY, looked: NOON + HOUR }]],
    ['hints were opened before or after the end', [{ hints: 2, hinted: NOON + HOUR }]],
  ])('say that nobody knows when %s', async (_, drafts) => {
    expect(await graded(...drafts)).toBe('unknown')
    expect(independent()).toBeUndefined()
  })
  it('say that nobody knows when the drafts are older than detailed answers', async () => {
    await empty()
    expect(await graded({ seen: NOON - 20 * DAY })).toBe('unknown')
    await empty()
    expect(await graded({ hints: 2 })).toBe('unknown')
  })
  it('know hints of the last days, also when nobody knows about the solution, and nothing about older hints', async () => {
    const looks = { seen: NOON - 20 * DAY, looked: NOON + HOUR, hints: 3 }
    expect(await graded({ ...looks, hinted: NOON - DAY })).toBe('steps')
    await empty()
    expect(await graded({ ...looks, hinted: NOON - 10 * DAY })).toBe('unknown')
  })
  it('keep what is known before new help is opened', async () => {
    pending([{ seen: NOON - 20 * DAY, looked: NOON - HOUR }])
    solution(NOON + DAY)
    await reload()
    to(NOON + 4 * DAY)
    await grade()
    expectAnswer('solution')
  })
  it('do not date untimed hints by an answer that was only graded later', async () => {
    await empty()
    start([code('p1'), code('p2')], { finishedAt: NOON })
    // One of the hints of an older version, opened nobody knows when.
    saveDraft({ ...draftOf('p2'), hints: 1 })
    to(NOON + 5 * DAY)
    await grade()
    to(NOON + 5 * DAY + 1000)
    record({ kind: 'problem', topic: T, item: 'p2', correct: true })
    expect(getState().attempts.at(-1)).toMatchObject({ hints: 1, hinted: NOON + 5 * DAY })
  })
})

it('a backup with a waiting exam has the help and the time in it', async () => {
  start([code('p1'), code('p2')])
  solution(NOON - HOUR)
  submit()
  solution(NOON + HOUR, 'p2')
  const file = exportProgress()
  await empty()
  to(NOON + 10 * DAY)
  await importProgress(file)
  await grade()
  await reload()
  expectAnswer('solution')
  expectAnswer('none', 'p2')
  await importProgress(exportProgress())
  expectAnswer('solution')
})

describe('practice between the end and the grade', () => {
  const practise = (time: number, correct: boolean, item = 'p1') => { to(time); record({ kind: 'problem', topic: T, item, correct }, draftOf(item)) }
  it('keeps the order of what happened, in the list and in the database', async () => {
    start()
    submit()
    solution(NOON + DAY)
    practise(NOON + DAY + 1000, true)
    to(NOON + 6 * DAY)
    await grade()
    const order = () => getState().attempts.filter((a) => a.item === 'p1').map((a) => [a.at - NOON, a.exam])
    expect(order()).toEqual([[0, ID], [DAY + 1000, undefined]])
    await reload()
    expect(order()).toEqual([[0, ID], [DAY + 1000, undefined]])
    expect(learningEvents(getState().attempts).filter((e) => e.exercise.id === 'p1').map((e) => [e.number, e.help])).toEqual([[1, 'none'], [2, 'solution']])
    expect(alone(learned().works.get(`${T}/p1`)!)).toBe(true)
  })
  it('stays the newest answer when the exam was wrong', async () => {
    start()
    submit()
    practise(NOON + 5 * DAY, true)
    java.answers = ['wrong']
    to(NOON + 6 * DAY)
    await grade()
    await reload()
    const { works, mastery, mistakes } = learned()
    expect(works.get(`${T}/p1`)!.seen.map((o) => o.ok)).toEqual([false, true])
    expect(mastery.topics.get(T)!.completion).toBeGreaterThan(0)
    // The mistake is as old as the exam, so the practice after 5 days already was a repeat of it.
    expect(mistakes).toMatchObject([{ misses: 1, stage: 2, lastDay: learningEvents(answers())[0].day + 5 }])
  })
})

it('mastery, repeats and history are the same as if Java had worked at once', async () => {
  const run = async (delay: number) => {
    await empty()
    start([code('p1'), code('p2'), code('p3')])
    solution(NOON - HOUR)
    submit()
    java.answers = ['right', 'right', 'wrong']
    to(NOON + delay)
    await grade()
    await reload()
    const { mastery, queue, mistakes, advice } = learned(NOON + 12 * DAY)
    const all = { topic: { ...mastery.topics.get(T)!, topic: T }, queue, mistakes, advice, days: learningEvents(getState().attempts).map((e) => [e.exercise.key, e.day, e.help]) }
    // Every answer has a random id.
    return JSON.parse(JSON.stringify(all, (key, v) => (key === 'id' && /^[\da-f]{8}-/.test(v) ? 'id' : v))) as typeof all
  }
  const [now, late] = [await run(0), await run(10 * DAY)]
  expect(late).toEqual(now)
  expect(now.topic.independent).toBe(0.2)
  expect(now.mistakes).toHaveLength(1)
})
