import { describe, expect, it } from 'vitest'
import { topics } from '../../content/index.ts'
import backup from './backup-v1.json'
import { itemsOf } from './content.ts'
import { exportProgress, getState, importProgress, readSettings, saveSettings } from './store.ts'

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
