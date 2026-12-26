import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Outcome } from '../java/check.ts'
import { gradeCode } from '../java/grade.ts'
import { learn } from './learn.ts'
import { record } from './record.ts'
import { exportProgress, getState, importProgress, openStore, restoreProgress, saveDraft, saveExam, type Exam, type ExamItem } from './store.ts'
import { submitExam } from './submit.ts'

const { fake } = await vi.hoisted(() => import('./idb.fixture.ts'))
vi.mock('idb', () => ({ openDB: async () => fake.db }))
/** Every program waits until the test gives its result, so nothing depends on how long something takes. */
const java = vi.hoisted(() => ({ waiting: [] as ((answer: 'right' | 'wrong' | 'lost') => void)[] }))
vi.mock('../java/check.ts', () => ({
  runTests: (_: unknown, problem: { tests: unknown[] }) => new Promise<Outcome>((resolve) => {
    java.waiting.push((answer) => resolve((answer === 'lost'
      ? { kind: 'broken', reason: 'lost', message: '' }
      : { kind: 'tests', tests: problem.tests.map(() => ({ pass: answer === 'right', expected: 'a', run: { stdout: 'b', stderr: '', end: 'ok' } })) }) as Outcome))
  }),
}))

const T = 'arrays-2d'
const ID = 'quiz-1-7'
const HOUR = 3600_000
const NOON = Date.parse('2026-12-10T12:00:00+03:00')
const mine = { 'Main.java': 'submitted' }
const draft = { 'Main.java': 'draft in the backup' }
const code = (item = 'p1', files: ExamItem['files'] = mine): ExamItem => ({ kind: 'problem', topic: T, item, points: 4, files })

const empty = async () => { await fake.rest(); fake.wipe(); await openStore() }
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(NOON - 9 * 24 * HOUR)
  java.waiting = []
  await empty()
  record({ kind: 'question', topic: T, item: 'q1', correct: true, given: '0' })
  vi.setSystemTime(NOON)
})
afterEach(() => { vi.useRealTimers() })

const put = (items: ExamItem[], more: Partial<Exam> = {}) => saveExam({ id: ID, preset: 'quiz-1', startedAt: NOON - HOUR, minutes: 120, items, ...more })
const exam = () => getState().exams.find((e) => e.id === ID)
const graded = () => getState().attempts.filter((a) => a.exam === ID)
/** A backup of what `make` leaves in an empty app. */
const backupOf = async (make: () => void) => { make(); await fake.rest(); const file = exportProgress(); await empty(); return file }
const unfinished = () => { put([code('p1', draft)]); saveDraft({ id: `${T}/p1`, files: draft, hints: 1, hinted: NOON - 2 * HOUR, tried: [] }) }
const start = () => gradeCode(ID, () => {})
const submitted = (items = [code()]) => { put(items); submitExam(exam()!) }
/** Everything a student can see, and everything that is saved. */
const all = () => {
  const { attempts, drafts, exams, settings, learning } = getState()
  const { mastery, queue, mistakes, advice, resolved, works } = learn(getState(), NOON + 24 * HOUR)
  const plain = (x: Exam[] | typeof attempts) => x.map((e) => JSON.parse(JSON.stringify({ ...e, key: undefined })))
  return structuredClone({ attempts: plain(attempts), drafts, exams: plain(exams), settings, learning, engine: JSON.parse(JSON.stringify({ topics: [...mastery.topics.values()].map((t) => ({ ...t, topic: t.topic.id })), concepts: [...mastery.concepts.values()], queue, mistakes, advice, resolved, works: [...works.values()] })) })
}
/** The old result arrives. What was restored must be the same afterwards, on the screen, in the engine and after a reload. */
async function arrives(grading: Promise<unknown>, answer: 'right' | 'wrong' | 'lost' = 'right') {
  await fake.rest()
  const before = all()
  java.waiting.shift()!(answer)
  expect(await grading).toBeUndefined()
  await fake.rest()
  expect(all()).toEqual(before)
  expect(java.waiting).toEqual([])
  await openStore()
  expect(all()).toEqual(before)
}

describe('progress is replaced while Java grades an exam', () => {
  it.each(['right', 'wrong', 'lost'] as const)('by a backup where the same exam was not finished (%s)', async (answer) => {
    const file = await backupOf(unfinished)
    submitted()
    const grading = start()
    await importProgress(file)
    await arrives(grading, answer)
    expect(exam()).toMatchObject({ items: [{ files: draft }] })
    expect(exam()!.finishedAt).toBeUndefined()
    expect(exam()!.items[0].score).toBeUndefined()
    expect(getState().drafts[`${T}/p1`].files).toEqual(draft)
    expect(graded()).toEqual([])
  })
  it('by a recovery copy from before the exam ended', async () => {
    const other = await backupOf(() => record({ kind: 'question', topic: T, item: 'q2', correct: true, given: '0' }))
    unfinished()
    await fake.rest()
    await importProgress(other)
    const [copy] = getState().recovery
    submitted()
    const grading = start()
    await restoreProgress(copy.savedAt)
    await arrives(grading)
    expect(exam()!.finishedAt).toBeUndefined()
    expect(graded()).toEqual([])
  })
  it('by a backup without this exam', async () => {
    const file = await backupOf(() => put([code('p2', draft)], { id: 'quiz-1-8' }))
    submitted()
    const grading = start()
    await importProgress(file)
    await arrives(grading)
    expect(getState().exams.map((e) => e.id)).toEqual(['quiz-1-8'])
    expect(getState().attempts.map((a) => a.item)).toEqual(['q1'])
  })
  it.each<[string, () => void]>([
    ['other code', () => submitted([code('p1', { 'Main.java': 'other' })])],
    ['the same code', () => submitted()],
    ['its problems in another order', () => submitted([code('p2'), code()])],
    ['another end', () => put([code()], { finishedAt: NOON - 60_000 })],
  ])('by the same exam that waits for Java with %s: only a new grading counts', async (_, make) => {
    const file = await backupOf(make)
    submitted()
    const old = start()
    await importProgress(file)
    await fake.rest()
    const { items, finishedAt } = exam()!
    // The report of the restored exam is already open when the old result comes.
    const fresh = start()
    java.waiting.shift()!('wrong')
    await old
    await fake.rest()
    expect(exam()!.items.map((i) => i.score)).toEqual(items.map(() => undefined))
    expect(graded()).toEqual([])
    for (const _ of items) { java.waiting.shift()!('right'); await fake.rest() }
    await fresh
    await fake.rest()
    await openStore()
    expect(exam()!.items).toMatchObject(items.map(({ item, files }) => ({ item, files, score: 4 })))
    expect(graded().map((a) => [a.item, a.correct, a.at])).toEqual(items.map((i) => [i.item, true, finishedAt]))
  })
  it('by the same exam with a grade', async () => {
    const file = await backupOf(() => {
      put([{ ...code('p1', draft), score: 2, detail: 'restored' }], { finishedAt: NOON - HOUR })
    })
    submitted()
    const grading = start()
    await importProgress(file)
    await arrives(grading)
    expect(exam()!.items).toMatchObject([{ score: 2, detail: 'restored', files: draft }])
  })
  it('after the first of several problems: its answer is gone with the old progress, and the others never start', async () => {
    const file = await backupOf(() => put([code('p1', draft), code('p2', draft), code('p3', draft)]))
    submitted([code(), code('p2'), code('p3')])
    const grading = start()
    java.waiting.shift()!('right')
    await fake.rest()
    expect(graded()).toHaveLength(1)
    expect(java.waiting).toHaveLength(1)
    await importProgress(file)
    await arrives(grading)
    expect(exam()!.items.map((i) => i.score)).toEqual([undefined, undefined, undefined])
  })
  it('at any moment of the import, also between saving it and showing it', async () => {
    const file = await backupOf(unfinished)
    for (let moment = 0; moment < 80; moment++) {
      await empty()
      submitted()
      const grading = start()
      await fake.rest()
      const importing = importProgress(file)
      for (let i = 0; i < moment; i++) await null
      java.waiting.shift()!('right')
      await Promise.all([grading, importing])
      await fake.rest()
      expect([moment, getState().stale, graded().length, exam()!.finishedAt, exam()!.items[0].score, exam()!.items[0].files]).toEqual([moment, false, 0, undefined, undefined, draft])
      await openStore()
      expect([moment, graded().length, exam()!.finishedAt, exam()!.items[0].score]).toEqual([moment, 0, undefined, undefined])
    }
  })
  it('twice in the same millisecond', async () => {
    const [first, second] = [await backupOf(() => submitted()), await backupOf(unfinished)]
    await importProgress(first)
    const grading = start()
    await importProgress(second)
    await arrives(grading)
  })
  it('by another tab that this one has not heard of', async () => {
    submitted()
    const grading = start()
    await fake.rest()
    fake.box.disk.settings.set('epoch', NOON + 5)
    fake.box.disk.attempts.clear()
    fake.box.disk.exams.set(ID, { ...exam(), items: [code('p1', draft)], finishedAt: undefined })
    java.waiting.shift()!('right')
    await grading
    await fake.rest()
    expect(getState().stale).toBe(true)
    await openStore()
    expect(graded()).toEqual([])
    expect(exam()!.items).toEqual([code('p1', draft)])
  })
})

describe('grading goes on', () => {
  const works = async (grading: Promise<unknown>) => {
    java.waiting.shift()!('right')
    expect(await grading).toBeUndefined()
    await fake.rest()
    await openStore()
    expect(exam()!.items).toMatchObject([{ score: 4, files: mine }])
    expect(graded()).toMatchObject([{ item: 'p1', correct: true, at: NOON }])
  }
  it('without any restore', async () => { submitted(); await works(start()) })
  it.each<[string, () => Promise<string>]>([
    ['is damaged', async () => '{'],
    ['can not be saved', async () => { const file = exportProgress(); fake.box.refuse = (store) => store === 'exams'; return file }],
  ])('when an import failed because the file %s', async (_, make) => {
    submitted()
    const grading = start()
    await fake.rest()
    await expect(importProgress(await make())).rejects.toThrow()
    fake.box.refuse = undefined
    await works(grading)
  })
})

describe('without a restore, a result still needs the exam it was made for', () => {
  it('and a device without space keeps its result on the screen, but saves no grade in an open exam', async () => {
    put([code()])
    await fake.rest()
    fake.box.refuse = (store) => store === 'exams'
    submitExam(exam()!)
    await fake.rest()
    const grading = start()
    java.waiting.shift()!('right')
    await grading
    await fake.rest()
    expect(getState().storageError).toBeTruthy()
    expect([exam()!.items[0].score, graded().length]).toEqual([4, 1])
    fake.box.refuse = undefined
    await openStore()
    expect([exam()!.finishedAt, exam()!.items[0].score, graded().length]).toEqual([undefined, undefined, 0])
  })
  it('and an exam that is not finished is never graded', async () => {
    unfinished()
    const before = all()
    expect(await start()).toBeUndefined()
    expect(java.waiting).toEqual([])
    expect(all()).toEqual(before)
  })
  it.each<[string, (saved: Exam) => Exam | undefined]>([
    ['is gone', () => undefined],
    ['is open again', ({ finishedAt: _, ...saved }) => saved],
    ['ended at another time', (saved) => ({ ...saved, finishedAt: NOON - 1 })],
    ['has other code', (saved) => ({ ...saved, items: [code('p1', draft), saved.items[1]] })],
    ['has another problem there', (saved) => ({ ...saved, items: [saved.items[1], saved.items[0]] })],
  ])('when the saved exam %s', async (_, change) => {
    submitted([code(), { ...code('p2'), score: 0 }])
    const grading = start()
    await fake.rest()
    const changed = change(fake.box.disk.exams.get(ID) as Exam)
    if (changed) fake.box.disk.exams.set(ID, changed)
    else fake.box.disk.exams.delete(ID)
    java.waiting.shift()!('right')
    await grading
    await fake.rest()
    expect(getState().exams).toEqual(changed ? [changed] : [])
    expect(fake.box.disk.exams.get(ID)).toEqual(changed)
    expect(graded().filter((a) => a.item === 'p1')).toEqual([])
  })
})
