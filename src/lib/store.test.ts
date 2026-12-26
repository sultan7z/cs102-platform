import { beforeEach, describe, expect, it, vi } from 'vitest'
import { topics } from '../../content/index.ts'
import { itemsOf } from './content.ts'
import backup from './backup-v1.json'
import { addAttempt, exportProgress, getState, importProgress, openStore, readSettings, restoreProgress, saveDraft, saveExam, saveLearning, saveSettings, type StudySession } from './store.ts'

/** A small database in memory for Node: writes count only when the transaction ends well. scripts/verify-ui.mjs tests the real one. */
const fake = vi.hoisted(() => {
  const KEYS: Record<string, string | undefined> = { attempts: 'key', drafts: 'id', exams: 'id' }
  const box = { disk: {} as Record<string, Map<unknown, unknown>>, refuse: undefined as ((store: string, key: unknown) => boolean) | undefined, next: 1 }
  const wipe = () => { box.disk = { attempts: new Map(), drafts: new Map(), exams: new Map(), settings: new Map() }; box.refuse = undefined }
  const store = (data: typeof box.disk, name: string) => {
    const put = async (value: Record<string, unknown>, key?: unknown) => {
      const id = KEYS[name] ? value[KEYS[name]] ?? box.next++ : key
      if (box.refuse?.(name, id)) throw new Error('QuotaExceededError')
      data[name].set(id, structuredClone(KEYS[name] ? { ...value, [KEYS[name]]: id } : value))
    }
    return { getAll: async () => structuredClone([...data[name].values()]), get: async (key: unknown) => structuredClone(data[name].get(key)), clear: async () => data[name].clear(), put, add: put }
  }
  /** Transactions wait for each other, as they do for the same stores in a browser. */
  let queue: Promise<void> = Promise.resolve()
  const db = {
    getAll: async (name: string) => { await queue; return store(box.disk, name).getAll() },
    get: async (name: string, key: unknown) => { await queue; return store(box.disk, name).get(key) },
    transaction: () => {
      const turn = queue
      let end!: () => void
      queue = new Promise((resolve) => { end = resolve })
      let draft: typeof box.disk | undefined
      const work = async () => { await turn; return (draft ??= Object.fromEntries(Object.entries(box.disk).map(([name, all]) => [name, new Map(all)]))) }
      const later = (name: string) => Object.fromEntries(['getAll', 'get', 'clear', 'put', 'add'].map((act) => [act, async (...args: unknown[]) => (store(await work(), name) as unknown as Record<string, (...a: unknown[]) => unknown>)[act](...args)]))
      // Waiting for the end is what saves the writes. Without that they are gone, as after abort().
      const done = { catch: () => {}, then: (ended: () => void) => { box.disk = draft ?? box.disk; end(); ended() } }
      return { objectStore: later, abort: end, done }
    },
  }
  const rest = async () => { let seen; do { seen = queue; await seen; await new Promise((r) => setTimeout(r)) } while (seen !== queue) }
  return { box, wipe, db, rest }
})
vi.mock('idb', () => ({ openDB: async () => fake.db }))
beforeEach(async () => { fake.wipe(); await openStore() })

/** backup-v1.json was exported by the app as it was before the redesign. Its data is invented. */
describe('backup from the first version', () => {
  it('is imported without losing anything', async () => {
    expect(await importProgress(JSON.stringify(backup))).toBe(backup.attempts.length)
    const { attempts, drafts, exams, settings } = getState()
    // Phase 2 adds to an old answer what its draft proves. Nothing that was in the file is different.
    expect(attempts.map(({ key, hints, shown, ...a }) => a)).toEqual(backup.attempts)
    expect(Object.values(drafts)).toEqual(expect.arrayContaining(backup.drafts))
    expect(exams).toEqual(backup.exams)
    expect(settings).toMatchObject(backup.settings)
  })
  it('points only to exercises that still exist', () => {
    const known = new Set(topics.flatMap((t) => [`${t.id}/lesson`, ...itemsOf(t).map((i) => `${t.id}/${i.item.id}`)]))
    expect(backup.attempts.filter((a) => !known.has(`${a.topic}/${a.item}`))).toEqual([])
  })
  it('keeps the same format, so an old copy of the app can read a new export', async () => {
    await importProgress(JSON.stringify(backup))
    saveSettings({ ui: 'ar', theme: 'light', codeSize: 16 })
    const again = JSON.parse(exportProgress())
    expect([again.format, again.version]).toEqual([backup.format, backup.version])
    expect(Object.keys(again).sort()).toEqual(Object.keys(backup).sort())
    expect(again.settings).toMatchObject({ ...backup.settings, ui: 'ar', theme: 'light', codeSize: 16 })
  })
  it('changes nothing when the file is damaged', async () => {
    await importProgress(JSON.stringify(backup))
    const before = exportProgress().replace(/"savedAt.*\n/, '')
    for (const text of ['{', '{}', JSON.stringify({ ...backup, format: 'x' }), JSON.stringify({ ...backup, attempts: [{}] })]) await expect(importProgress(text)).rejects.toThrow()
    expect(exportProgress().replace(/"savedAt.*\n/, '')).toBe(before)
  })
})

describe('display settings', () => {
  it('drops impossible values', () => {
    const strange = { ui: 'fr', theme: 'pink', daily: 0, codeSize: 400, panes: { task: 99, result: 1 } } as unknown as Parameters<typeof readSettings>[0]
    expect(readSettings(strange)).toMatchObject({ ui: undefined, theme: undefined, daily: undefined, codeSize: undefined, panes: undefined, goal: 90 })
  })
  it('keeps possible ones', () => expect(readSettings({ ui: 'ar', theme: 'light', daily: 5, codeSize: 18, panes: { task: 30, result: 25 } })).toMatchObject({ ui: 'ar', theme: 'light', daily: 5, codeSize: 18, panes: { task: 30, result: 25 } }))
})

type Json = Record<string, any>
const copy = (): Json => structuredClone(backup)
const text = (change: (b: Json) => void) => { const b = copy(); change(b); return JSON.stringify(b) }
const disk = () => structuredClone(fake.box.disk)

/** The file from the independent review: one answer instead of 81, and an exam format without topics and numbers. */
const reported = text((b) => { b.attempts = b.attempts.slice(0, 1); b.settings.presets = { 'quiz-1': { minutes: 20 } } })

describe('the damaged backup from the review', () => {
  it('is refused, and all 81 answers stay in the database', async () => {
    await importProgress(JSON.stringify(backup))
    const before = disk()
    expect(before.attempts.size).toBe(81)
    await expect(importProgress(reported)).rejects.toMatchObject({ message: 'This progress file is damaged, so nothing was changed.', place: 'settings.presets.quiz-1.covers' })
    expect(fake.box.disk).toEqual(before)
    expect(getState().attempts).toHaveLength(81)
  })
  it('does no harm where an older version already imported it', async () => {
    const { attempts, settings } = JSON.parse(reported)
    fake.box.disk.settings.set('main', settings)
    fake.box.disk.attempts.set(1, { ...attempts[0], key: 1 })
    await openStore()
    expect(getState()).toMatchObject({ settings: { presets: {} }, attempts: [{ key: 1 }], unreadable: 0 })
  })
})

describe('recovery copies', () => {
  const smaller = text((b) => { b.attempts = b.attempts.slice(0, 5); b.exams = []; b.attempts.forEach((a: Json) => delete a.exam) })
  it('keep what a valid import replaced, also after a restart, and the way back can be undone', async () => {
    await importProgress(JSON.stringify(backup))
    expect(getState().recovery).toEqual([])
    const full = JSON.parse(exportProgress())
    await importProgress(smaller)
    await openStore()
    const [saved] = getState().recovery
    expect(getState().attempts).toHaveLength(5)
    expect(saved).toMatchObject({ attempts: 81, drafts: backup.drafts.length, exams: 1 })
    await restoreProgress(saved.savedAt)
    const { savedAt: _, ...now } = JSON.parse(exportProgress())
    expect(full).toMatchObject(now)
    expect(getState().recovery).toMatchObject([{ attempts: 5 }])
    await restoreProgress(getState().recovery[0].savedAt)
    expect(getState().attempts).toHaveLength(5)
  })
  /** Found by the independent review of Phase 1.1: a changed goal was replaced and no copy was left. */
  it('keep changed settings when there are no answers yet', async () => {
    saveSettings({ daily: 11 })
    const other = text((b) => { b.attempts = []; b.drafts = []; b.exams = []; b.settings.daily = 25 })
    await importProgress(other)
    expect(getState().settings.daily).toBe(25)
    expect(getState().recovery).toMatchObject([{ attempts: 0, drafts: 0, exams: 0 }])
    await restoreProgress(getState().recovery[0].savedAt)
    expect(getState().settings).toMatchObject({ daily: 11, presets: {}, grades: {}, goal: 90 })
    await restoreProgress(getState().recovery[0].savedAt)
    expect(getState().settings.daily).toBe(25)
  })
  it.each<[string, Parameters<typeof saveSettings>[0]]>([
    ['an exam format', { presets: { 'quiz-1': { minutes: 20, covers: ['arrays-2d'], mix: { questions: 5, traces: 1, bugs: 1, problems: 0 } } } }],
    ['points', { grades: { [Object.keys(backup.settings.grades)[0]]: 1 } }],
    ['the grade goal', { goal: 80 }],
    ['the project plan', { plan: { done: ['x'], notes: {} } }],
    ['the language', { ui: 'ar', language: 'ar' }],
    ['the theme', { theme: 'light' }],
    ['word suggestions', { suggestions: false }],
    ['a setting of a newer version', { learning: { minutes: 45 } } as object],
  ])('keep %s', async (_, patch) => {
    saveSettings(patch)
    await importProgress(JSON.stringify(backup))
    expect(getState().recovery).toHaveLength(1)
    await restoreProgress(getState().recovery[0].savedAt)
    expect(getState().settings).toMatchObject(patch)
  })
  it('are not made for a device that nobody has used', async () => {
    await importProgress(JSON.stringify(backup))
    expect(getState().recovery).toEqual([])
    fake.wipe()
    await openStore()
    saveSettings({ daily: 11 })
    saveSettings({ daily: 10, theme: 'system', codeSize: 14, ui: 'en' })
    await importProgress(JSON.stringify(backup))
    expect(getState().recovery).toEqual([])
  })
  it('are at most three', async () => {
    for (let i = 0; i < 6; i++) await importProgress(JSON.stringify(backup))
    const { recovery } = getState()
    expect(recovery).toHaveLength(3)
    expect(new Set(recovery.map((r) => r.savedAt)).size).toBe(3)
  })
  it('are not part of an export', async () => {
    await importProgress(JSON.stringify(backup))
    await importProgress(smaller)
    expect(exportProgress()).not.toContain('recovery')
  })
  it.each([
    ['the copy', (store: string, key: unknown) => store === 'settings' && key === 'recovery'],
    ['the new answers', (store: string) => store === 'attempts'],
    ['the new settings', (store: string, key: unknown) => store === 'settings' && key === 'main'],
  ])('nothing is replaced when %s can not be saved', async (_, refuse) => {
    await importProgress(JSON.stringify(backup))
    const before = disk()
    fake.box.refuse = refuse
    await expect(importProgress(smaller)).rejects.toThrow('nothing was changed')
    expect(fake.box.disk).toEqual(before)
    expect(getState().attempts).toHaveLength(81)
  })
  it('an unknown copy changes nothing', async () => {
    await importProgress(JSON.stringify(backup))
    const before = disk()
    await expect(restoreProgress(1)).rejects.toThrow('no longer there')
    expect(fake.box.disk).toEqual(before)
  })
})

describe('entries that can not be read', () => {
  it('are left out of the pages and of an export, but stay in the database', async () => {
    await importProgress(JSON.stringify(backup))
    const [exam] = backup.exams
    fake.box.disk.exams.set(exam.id, { ...exam, items: [{ kind: 'question' }] })
    fake.box.disk.drafts.set('x', { id: 'x' })
    await openStore()
    expect(getState()).toMatchObject({ exams: [], unreadable: 2 })
    expect(fake.box.disk.exams.size).toBe(1)
    expect(await importProgress(exportProgress())).toBe(81)
  })
})

/** A device as Phase 1.1 left it: the same stores, without the record of Phase 2. */
const oldDevice = async () => {
  fake.wipe()
  backup.attempts.forEach((a, i) => fake.box.disk.attempts.set(i + 1, { ...a, key: i + 1 }))
  backup.drafts.forEach((d) => fake.box.disk.drafts.set(d.id, d))
  backup.exams.forEach((e) => fake.box.disk.exams.set(e.id, e))
  fake.box.disk.settings.set('main', backup.settings)
  return disk()
}
const strip = (all: Map<unknown, unknown>) => [...all.values()].map((a) => { const { hints, shown, ...rest } = a as Json; return rest })

describe('the update from Phase 1.1', () => {
  it('keeps everything, adds only what drafts prove, and saves a copy first', async () => {
    const before = await oldDevice()
    await openStore()
    expect(strip(fake.box.disk.attempts)).toEqual([...before.attempts.values()])
    expect([fake.box.disk.drafts, fake.box.disk.exams, fake.box.disk.settings.get('main')]).toEqual([before.drafts, before.exams, before.settings.get('main')])
    expect(getState().recovery).toMatchObject([{ why: 'update', attempts: 81, drafts: 11, exams: 1 }])
    const [copy] = fake.box.disk.settings.get('recovery') as Json[]
    expect(copy.attempts).toEqual([...before.attempts.values()])
  })
  it('runs once', async () => {
    await oldDevice()
    await openStore()
    const after = disk()
    await openStore()
    expect(fake.box.disk).toEqual(after)
  })
  it('makes no copy on an empty device', async () => {
    expect(getState().recovery).toEqual([])
    expect(fake.box.disk.settings.get('learning')).toMatchObject({ version: 2 })
  })
  it('does not push out an older copy', async () => {
    await oldDevice()
    const old = [1, 2, 3].map((savedAt) => ({ savedAt, attempts: [], drafts: [], exams: [], settings: {} }))
    fake.box.disk.settings.set('recovery', old)
    await openStore()
    expect(getState().recovery).toHaveLength(4)
  })
  it.each([
    ['the copy', (store: string, key: unknown) => store === 'settings' && key === 'recovery'],
    ['one answer', (store: string, key: unknown) => store === 'attempts' && key === 40],
    ['the new record', (store: string, key: unknown) => store === 'settings' && key === 'learning'],
  ])('changes nothing when %s can not be saved, still shows everything, and tries again', async (_, refuse) => {
    const before = await oldDevice()
    const problem = [...before.attempts.values()].findIndex((a) => (a as Json).kind === 'problem') + 1
    fake.box.refuse = (store, key) => refuse(store, store === 'attempts' && key === problem ? 40 : key)
    await openStore()
    expect(fake.box.disk).toEqual(before)
    expect(getState()).toMatchObject({ ready: true, unreadable: 0 })
    expect(getState().attempts).toHaveLength(81)
    fake.box.refuse = undefined
    await openStore()
    expect(getState().recovery).toHaveLength(1)
  })
  it('can be undone: an older app reads the copy, and going back brings the old answers', async () => {
    const before = await oldDevice()
    await openStore()
    await restoreProgress(getState().recovery[0].savedAt)
    expect(strip(fake.box.disk.attempts).map(({ key, ...a }) => a)).toEqual([...before.attempts.values()].map((a) => { const { key, ...rest } = a as Json; return rest }))
  })
})

const study: StudySession = { id: 's1', startedAt: 1_798_000_000_000, minutes: 30, seconds: 60, steps: [{ role: 'predict', topic: 'arrays-2d', kind: 'trace', item: 't1', minutes: 4, state: 'done' }, { role: 'explain', topic: 'arrays-2d', kind: 'section', item: '2', minutes: 3 }] }

describe('what Phase 2 saves', () => {
  it('goes through an export and an import', async () => {
    addAttempt({ kind: 'problem', topic: 'arrays-2d', item: 'p1', correct: false, hints: 2, shown: 5, seconds: 90, error: 'logic', review: true, session: 's1' })
    saveDraft({ id: 'arrays-2d/p1', files: { 'Main.java': 'x' }, hints: 2, tried: ['a'], seen: 5, looked: 9, passed: 0 })
    saveLearning({ sessions: [study], skipped: { 'weak/loops': 20_800 } })
    saveSettings({ minutes: 45, custom: [{ id: 'custom-1', title: 'Lab test', start: '2027-02-01T08:00:00+03:00', minutes: 40, covers: ['arrays-2d'], mix: { questions: 5, traces: 1, bugs: 1, problems: 1 } }] })
    const { attempts, drafts, settings, learning } = getState()
    const file = exportProgress()
    fake.wipe()
    await openStore()
    await importProgress(file)
    expect(getState()).toMatchObject({ drafts, settings, learning })
    expect(getState().attempts.map(({ key, ...a }) => a)).toEqual(attempts)
  })
  it('is part of a recovery copy', async () => {
    saveLearning({ sessions: [study] })
    await importProgress(JSON.stringify(backup))
    expect(getState().learning.sessions).toEqual([])
    await restoreProgress(getState().recovery[0].savedAt)
    expect(getState().learning.sessions).toEqual([study])
  })
  it('keeps only the last study sessions', () => {
    saveLearning({ sessions: Array.from({ length: 60 }, (_, i) => ({ ...study, id: `s${i}` })) })
    expect(getState().learning.sessions).toHaveLength(40)
    expect(getState().learning.sessions.at(-1)?.id).toBe('s59')
  })
  it('accepts the result of an own assessment', async () => {
    const exam = { ...structuredClone(backup.exams[0]), id: 'custom-1-5', preset: 'custom-1' }
    await importProgress(text((b) => { b.exams.push(exam) }))
    expect(getState().exams).toHaveLength(2)
  })
  it.each<[string, (b: Json) => void, string]>([
    ['a session', (b) => { b.learning = { version: 2, sessions: [{ ...study, minutes: 0 }], skipped: {} } }, 'learning.sessions[0].minutes'],
    ['two sessions with one id', (b) => { b.learning = { version: 2, sessions: [study, study], skipped: {} } }, 'learning.sessions[1]'],
    ['hints', (b) => { b.attempts[0].hints = -1 }, 'attempts[0].hints'],
    ['an own assessment', (b) => { b.settings.custom = [{ id: 'quiz-1' }] }, 'settings.custom[0].minutes'],
  ])('refuses a file with damaged %s', async (_, change, place) => expect(importProgress(text(change))).rejects.toMatchObject({ place }))
})

describe('data of a newer version', () => {
  it('is refused when it changes what is known', async () => expect(importProgress(text((b) => { b.learning = { version: 3 } }))).rejects.toThrow('newer version'))
  it('is kept and exported again when it is something extra', async () => {
    await importProgress(text((b) => { b.flashcards = [{ id: 1 }]; b.attempts[0].mood = 'x'; b.settings.later = { a: 1 } }))
    await openStore()
    saveSettings({ goal: 80 })
    const again = JSON.parse(exportProgress())
    expect(again.flashcards).toEqual([{ id: 1 }])
    expect(again.attempts[0].mood).toBe('x')
    expect(again.settings).toMatchObject({ later: { a: 1 }, goal: 80 })
  })
  it('on this device is not overwritten', async () => {
    const later = { version: 9, sessions: [{ strange: true }], skipped: {} }
    fake.box.disk.settings.set('learning', later)
    await openStore()
    saveLearning({ sessions: [study] })
    await fake.rest()
    expect(fake.box.disk.settings.get('learning')).toEqual(later)
  })
})

describe('two tabs', () => {
  /** What the other tab did, seen from this one: the progress in the database is another one. */
  const otherTab = () => { fake.box.disk.settings.set('epoch', 123); fake.box.disk.attempts.clear() }
  it.each([
    ['answer', () => addAttempt({ kind: 'trace', topic: 'arrays-2d', item: 't1', correct: true })],
    ['draft', () => saveDraft({ id: 'arrays-2d/p1', files: { 'Main.java': 'old' }, hints: 0, tried: [] })],
    ['exam', () => saveExam(backup.exams[0] as Parameters<typeof saveExam>[0])],
    ['setting', () => saveSettings({ goal: 50 })],
    ['study session', () => saveLearning({ sessions: [study] })],
  ])('an %s of the old progress never reaches the new one', async (_, write) => {
    await importProgress(JSON.stringify(backup))
    otherTab()
    const before = disk()
    write()
    await fake.rest()
    expect(fake.box.disk).toEqual(before)
    expect(getState().stale).toBe(true)
    // Until the page loads again nothing else is saved either.
    saveSettings({ goal: 40 })
    await fake.rest()
    expect(fake.box.disk).toEqual(before)
  })
  it('saves normally after a replacement in the same tab', async () => {
    await importProgress(JSON.stringify(backup))
    saveSettings({ goal: 55 })
    await fake.rest()
    expect(fake.box.disk.settings.get('main')).toMatchObject({ goal: 55 })
    expect(getState().stale).toBeFalsy()
  })
})
