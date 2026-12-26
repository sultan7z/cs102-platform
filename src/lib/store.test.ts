import { beforeEach, describe, expect, it, vi } from 'vitest'
import { topics } from '../../content/index.ts'
import { itemsOf } from './content.ts'
import backup from './backup-v1.json'
import { exportProgress, getState, importProgress, openStore, readSettings, restoreProgress, saveSettings } from './store.ts'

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
  const db = {
    getAll: (name: string) => store(box.disk, name).getAll(),
    get: (name: string, key: unknown) => store(box.disk, name).get(key),
    put: (name: string, value: Record<string, unknown>, key?: unknown) => store(box.disk, name).put(value, key),
    add: (name: string, value: Record<string, unknown>) => store(box.disk, name).add(value),
    transaction: () => {
      const draft = Object.fromEntries(Object.entries(box.disk).map(([name, all]) => [name, new Map(all)]))
      // Waiting for the end is what saves the writes. Without that they are gone, as after abort().
      const done = { catch: () => {}, then: (ended: () => void) => { box.disk = draft; ended() } }
      return { objectStore: (name: string) => store(draft, name), abort: () => {}, done }
    },
  }
  return { box, wipe, db }
})
vi.mock('idb', () => ({ openDB: async () => fake.db }))
beforeEach(async () => { fake.wipe(); await openStore() })

/** backup-v1.json was exported by the app as it was before the redesign. Its data is invented. */
describe('backup from the first version', () => {
  it('is imported without losing anything', async () => {
    expect(await importProgress(JSON.stringify(backup))).toBe(backup.attempts.length)
    const { attempts, drafts, exams, settings } = getState()
    expect(attempts.map(({ key, ...a }) => a)).toEqual(backup.attempts)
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
