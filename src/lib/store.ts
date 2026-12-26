import { openDB, type IDBPDatabase } from 'idb'
import { useSyncExternalStore } from 'react'
import { attempt as attemptCheck, BACKUP_FORMAT, BackupError, draft as draftCheck, exam as examCheck, passes, readBackup, settingChecks, type Stored } from './backup.ts'

export type Kind = 'lesson' | 'question' | 'trace' | 'bug' | 'problem'

export interface Attempt {
  key?: number
  at: number
  kind: Kind
  topic: string
  item: string
  correct: boolean
  given?: string
  exam?: string
}

/** `tried` holds a fingerprint of each different version that was run. `seen` is when the solution was opened. */
export interface Draft { id: string; files: Record<string, string>; hints: number; tried: string[]; seen?: number }

export interface ExamItem {
  kind: Exclude<Kind, 'lesson'>
  topic: string
  item: string
  points: number
  /** Option number, typed output, or "File.java:line". */
  answer?: string
  files?: Record<string, string>
  /** Missing until the item is graded. */
  score?: number
  detail?: string
}

export interface Exam { id: string; preset: string; startedAt: number; minutes: number; items: ExamItem[]; finishedAt?: number }

export interface ExamChoice { minutes: number; covers: string[]; mix: { questions: number; traces: number; bugs: number; problems: number } }

/** The project page: ids of ticked points, and what you wrote for each question. */
export interface Plan { done: string[]; notes: Record<string, string> }

export interface Settings {
  language: 'en' | 'ar'
  suggestions: boolean
  presets: Record<string, ExamChoice>
  /** Points per part of the grade. A missing part is not graded yet. */
  grades: Record<string, number>
  goal: number
  plan: Plan
  /** Language of the interface. `language` above is for explanations. */
  ui?: 'en' | 'ar'
  theme?: 'system' | 'dark' | 'light'
  /** Exercises the student wants to do each day. */
  daily?: number
  /** Text size of the code editor in pixels. */
  codeSize?: number
  /** The side bar shows only icons. */
  rail?: boolean
  /** Width of the task and of the result in the code workspace, in percent. */
  panes?: { task: number; result: number }
}

/** What a recovery copy holds, without its content. */
export interface Recovery { savedAt: number; attempts: number; drafts: number; exams: number }

export interface State {
  ready: boolean
  attempts: Attempt[]
  drafts: Record<string, Draft>
  exams: Exam[]
  settings: Settings
  /** Copies of what an import or a restore replaced, newest first. */
  recovery: Recovery[]
  /** Saved entries that this version can't read. They stay in the database but are not shown. */
  unreadable: number
  storageError?: string
}

const DEFAULTS: Settings = { language: 'en', suggestions: true, presets: {}, grades: {}, goal: 90, plan: { done: [], notes: {} } }
export const DAILY = { default: 10, min: 1, max: 60 }
export const CODE_SIZE = { default: 14, min: 12, max: 22 }
const RECOVERY = 'recovery'
const KEEP_COPIES = 3
const STORES = ['attempts', 'drafts', 'exams', 'settings'] as const

const within = (value: unknown, min: number, max: number) => (typeof value === 'number' && value >= min && value <= max ? value : undefined)
const oneOf = <V>(value: unknown, all: readonly V[]) => (all.includes(value as V) ? value as V : undefined)

const onlyGood = <V>(all: Record<string, V> | undefined, good: (id: string, v: V) => boolean) => Object.fromEntries(Object.entries(all ?? {}).filter(([id, v]) => good(id, v)))

/** Fills in defaults and drops everything that is not possible, so that saved settings can never break a screen. */
export function readSettings(stored: Partial<Settings> = {}): Settings {
  const { panes } = stored
  const good = <K extends keyof typeof settingChecks>(key: K): Settings[K] => (passes(settingChecks[key], stored[key]) ? stored[key] as Settings[K] : DEFAULTS[key])
  return {
    ...stored,
    language: good('language'),
    suggestions: good('suggestions'),
    goal: good('goal'),
    plan: good('plan'),
    presets: onlyGood(stored.presets, (id, choice) => passes(settingChecks.presets, { [id]: choice })),
    grades: onlyGood(stored.grades, (id, points) => passes(settingChecks.grades, { [id]: points })),
    ui: oneOf(stored.ui, ['en', 'ar'] as const),
    theme: oneOf(stored.theme, ['system', 'dark', 'light'] as const),
    daily: within(stored.daily, DAILY.min, DAILY.max),
    codeSize: within(stored.codeSize, CODE_SIZE.min, CODE_SIZE.max),
    rail: stored.rail === true || undefined,
    panes: panes && within(panes.task, 10, 60) && within(panes.result, 10, 60) ? panes : undefined,
  }
}

let state: State = { ready: false, attempts: [], drafts: {}, exams: [], settings: DEFAULTS, recovery: [], unreadable: 0 }
let db: IDBPDatabase | undefined
const listeners = new Set<() => void>()

function set(patch: Partial<State>) {
  state = { ...state, ...patch }
  listeners.forEach((notify) => notify())
}

const subscribe = (notify: () => void) => {
  listeners.add(notify)
  return () => void listeners.delete(notify)
}

export const useStore = () => useSyncExternalStore(subscribe, () => state)
export const getState = () => state

/** Someone whose browser is in Arabic starts in Arabic. Later the saved settings decide. */
const firstVisit = (): Partial<Settings> => (navigator.language.startsWith('ar') ? { ui: 'ar', language: 'ar' } : {})

/** Shows what the database holds. An entry that would break a page is left out, but not deleted. */
async function load(from: IDBPDatabase) {
  const [attempts, drafts, exams, settings, copies = []] = await Promise.all([from.getAll('attempts'), from.getAll('drafts'), from.getAll('exams'), from.get('settings', 'main'), from.get('settings', RECOVERY)])
  const good = { attempts: attempts.filter((a) => passes(attemptCheck, a)), drafts: drafts.filter((d) => passes(draftCheck, d)), exams: exams.filter((e) => passes(examCheck, e)) }
  set({
    ...good,
    drafts: Object.fromEntries(good.drafts.map((d: Draft) => [d.id, d])),
    settings: readSettings(settings ?? firstVisit()),
    recovery: copies.map((c: Copy) => ({ savedAt: c.savedAt, attempts: c.attempts.length, drafts: c.drafts.length, exams: c.exams.length })),
    unreadable: attempts.length + drafts.length + exams.length - good.attempts.length - good.drafts.length - good.exams.length,
  })
}

export async function openStore() {
  try {
    db = await openDB('cs102', 1, {
      upgrade(d) {
        d.createObjectStore('attempts', { keyPath: 'key', autoIncrement: true })
        d.createObjectStore('drafts', { keyPath: 'id' })
        d.createObjectStore('exams', { keyPath: 'id' })
        d.createObjectStore('settings')
      },
    })
    await load(db)
    set({ ready: true })
    void navigator.storage?.persist?.()
  } catch (e) {
    set({ ready: true, storageError: e instanceof Error ? e.message : String(e) })
  }
}

const saved = (work?: Promise<unknown>) => work?.catch((e) => set({ storageError: String(e?.message ?? e) }))

export function addAttempt(attempt: Omit<Attempt, 'at'>) {
  const full = { ...attempt, at: Date.now() }
  set({ attempts: [...state.attempts, full] })
  void saved(db?.add('attempts', full))
}

export function saveDraft(draft: Draft) {
  set({ drafts: { ...state.drafts, [draft.id]: draft } })
  void saved(db?.put('drafts', draft))
}

export function saveExam(exam: Exam) {
  const others = state.exams.filter((e) => e.id !== exam.id)
  set({ exams: [...others, exam].sort((a, b) => a.startedAt - b.startedAt) })
  void saved(db?.put('exams', exam))
}

export function saveSettings(patch: Partial<Settings>) {
  const settings = { ...state.settings, ...patch }
  set({ settings })
  void saved(db?.put('settings', settings, 'main'))
}

export function exportProgress() {
  const { attempts, drafts, exams, settings } = state
  // An answer from an exam that can't be read is still an answer, but the file must not point to an exam it does not have.
  const data = attempts.map(({ key: _, exam, ...rest }) => (exam === undefined || !exams.some((e) => e.id === exam) ? rest : { ...rest, exam }))
  return JSON.stringify({ format: BACKUP_FORMAT, version: 1, savedAt: new Date().toISOString(), attempts: data, drafts: Object.values(drafts), exams, settings }, null, 1)
}

interface Copy extends Stored { savedAt: number }
/** The settings without everything that only says the default, so that two of them can be compared. */
function customised(stored: Partial<Settings>) {
  const { ui = 'en', theme = 'system', daily = DAILY.default, codeSize = CODE_SIZE.default, ...rest } = readSettings(stored)
  return Object.fromEntries(Object.entries({ ui, theme, daily, codeSize, ...rest }).filter(([, v]) => v !== undefined))
}
const sorted = (v: unknown): unknown => (typeof v === 'object' && v !== null && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1)).map(([key, x]) => [key, sorted(x)])) : v)
const sameSettings = (a: Partial<Settings>, b: Partial<Settings>) => JSON.stringify(sorted(customised(a))) === JSON.stringify(sorted(customised(b)))

/** Any answer, any code, and any setting that somebody changed. Only a device nobody has used yet has nothing to lose. */
const worthKeeping = ({ attempts, drafts, exams, settings }: Stored) => !!(attempts.length || drafts.length || exams.length || (settings && !sameSettings(settings, firstVisit())))

/**
 * Puts other progress in place of the current one. The current one is first saved as a recovery copy.
 * Everything is one transaction: when the copy or anything after it can't be saved, the database stays as it was.
 */
async function replaceWith(choose: (copies: Copy[]) => { next: Stored; others: Copy[] }) {
  if (!db) throw new BackupError("Progress can't be saved on this device, so nothing was replaced.")
  const tx = db.transaction(STORES, 'readwrite')
  tx.done.catch(() => {})
  const [attempts, drafts, exams, settings] = STORES.map((name) => tx.objectStore(name))
  try {
    const now: Stored = { attempts: await attempts.getAll(), drafts: await drafts.getAll(), exams: await exams.getAll(), settings: await settings.get('main') }
    const copies: Copy[] = await settings.get(RECOVERY) ?? []
    const { next, others } = choose(copies)
    const savedAt = Math.max(Date.now(), ...copies.map((c) => c.savedAt + 1))
    await settings.put((worthKeeping(now) ? [{ savedAt, ...now }, ...others] : others).slice(0, KEEP_COPIES), RECOVERY)
    await Promise.all([attempts.clear(), drafts.clear(), exams.clear()])
    await Promise.all([...next.attempts.map((a) => attempts.add(a)), ...next.drafts.map((d) => drafts.put(d)), ...next.exams.map((e) => exams.put(e)), settings.put(next.settings, 'main')])
    await tx.done
  } catch (e) {
    try { tx.abort() } catch { /* It has already ended. */ }
    if (e instanceof BackupError) throw e
    throw new BackupError('The recovery copy or the new progress could not be saved, so nothing was changed. This device may be out of space.')
  }
  await load(db)
}

/** Replaces all progress with the backup, or changes nothing if the file is not valid. */
export async function importProgress(text: string) {
  const { attempts, drafts, exams, settings } = readBackup(text)
  const { ui, theme, daily, codeSize, rail, panes } = state.settings
  // Backups of the first version know nothing about the look, so it stays as it is on this device.
  await replaceWith((copies) => ({ next: { attempts, drafts, exams, settings: readSettings({ ui, theme, daily, codeSize, rail, panes, ...settings }) }, others: copies }))
  return attempts.length
}

/** Brings back a recovery copy. What it replaces becomes a recovery copy too, so this can also be undone. */
export async function restoreProgress(savedAt: number) {
  await replaceWith((copies) => {
    const next = copies.find((c) => c.savedAt === savedAt)
    if (!next) throw new BackupError('This recovery copy is no longer there, so nothing was changed.')
    return { next, others: copies.filter((c) => c !== next) }
  })
  return state.attempts.length
}
