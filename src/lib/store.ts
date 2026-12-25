import { openDB, type IDBPDatabase } from 'idb'
import { useSyncExternalStore } from 'react'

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

export interface State { ready: boolean; attempts: Attempt[]; drafts: Record<string, Draft>; exams: Exam[]; settings: Settings; storageError?: string }

const DEFAULTS: Settings = { language: 'en', suggestions: true, presets: {}, grades: {}, goal: 90, plan: { done: [], notes: {} } }
export const DAILY = { default: 10, min: 1, max: 60 }
export const CODE_SIZE = { default: 14, min: 12, max: 22 }
const BACKUP_FORMAT = 'cs102-progress'

const within = (value: unknown, min: number, max: number) => (typeof value === 'number' && value >= min && value <= max ? value : undefined)
const oneOf = <V>(value: unknown, all: readonly V[]) => (all.includes(value as V) ? value as V : undefined)

/** Fills in defaults and drops display settings that are not possible, so a strange backup cannot break the screen. */
export function readSettings(stored?: Partial<Settings>): Settings {
  const { panes } = stored ?? {}
  return {
    ...DEFAULTS,
    ...stored,
    ui: oneOf(stored?.ui, ['en', 'ar'] as const),
    theme: oneOf(stored?.theme, ['system', 'dark', 'light'] as const),
    daily: within(stored?.daily, DAILY.min, DAILY.max),
    codeSize: within(stored?.codeSize, CODE_SIZE.min, CODE_SIZE.max),
    rail: stored?.rail === true || undefined,
    panes: panes && within(panes.task, 10, 60) && within(panes.result, 10, 60) ? panes : undefined,
  }
}

let state: State = { ready: false, attempts: [], drafts: {}, exams: [], settings: DEFAULTS }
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
    const [attempts, drafts, exams, settings] = await Promise.all([db.getAll('attempts'), db.getAll('drafts'), db.getAll('exams'), db.get('settings', 'main')])
    set({ ready: true, attempts, drafts: Object.fromEntries(drafts.map((d: Draft) => [d.id, d])), exams, settings: readSettings(settings ?? firstVisit()) })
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
  const data = attempts.map(({ key: _, ...rest }) => rest)
  return JSON.stringify({ format: BACKUP_FORMAT, version: 1, savedAt: new Date().toISOString(), attempts: data, drafts: Object.values(drafts), exams, settings }, null, 1)
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

function readBackup(text: string) {
  let data: unknown
  try { data = JSON.parse(text) } catch { throw new Error('This file is not valid JSON.') }
  if (!isRecord(data) || data.format !== BACKUP_FORMAT || data.version !== 1) throw new Error('This is not a CS102 progress file.')
  const { attempts, drafts, exams, settings } = data
  const goodAttempt = (a: unknown) => isRecord(a) && typeof a.at === 'number' && typeof a.topic === 'string' && typeof a.item === 'string' && typeof a.correct === 'boolean'
  const goodDraft = (d: unknown) => isRecord(d) && typeof d.id === 'string' && isRecord(d.files) && Array.isArray(d.tried)
  const goodExam = (e: unknown) => isRecord(e) && typeof e.id === 'string' && typeof e.startedAt === 'number' && typeof e.minutes === 'number' && Array.isArray(e.items)
  const goodSettings = (s: unknown) => isRecord(s)
    && [s.presets, s.grades, s.plan].every((v) => v === undefined || isRecord(v))
    && (!isRecord(s.grades) || Object.values(s.grades).every((v) => typeof v === 'number'))
    && (!isRecord(s.plan) || (Array.isArray(s.plan.done) && isRecord(s.plan.notes) && Object.values(s.plan.notes).every((v) => typeof v === 'string')))
  if (!Array.isArray(attempts) || !attempts.every(goodAttempt) || !Array.isArray(drafts) || !drafts.every(goodDraft) || !Array.isArray(exams) || !exams.every(goodExam) || !goodSettings(settings)) {
    throw new Error('This progress file is damaged, so nothing was changed.')
  }
  return { attempts: attempts as Attempt[], drafts: drafts as Draft[], exams: exams as Exam[], settings: readSettings(settings as Partial<Settings>) }
}

/** Replaces all progress with the backup, or changes nothing if the file is not valid. */
export async function importProgress(text: string) {
  const backup = readBackup(text)
  if (db) {
    const tx = db.transaction(['attempts', 'drafts', 'exams', 'settings'], 'readwrite')
    await Promise.all([tx.objectStore('attempts').clear(), tx.objectStore('drafts').clear(), tx.objectStore('exams').clear()])
    for (const a of backup.attempts) void tx.objectStore('attempts').add(a)
    for (const d of backup.drafts) void tx.objectStore('drafts').put(d)
    for (const e of backup.exams) void tx.objectStore('exams').put(e)
    void tx.objectStore('settings').put(backup.settings, 'main')
    await tx.done
  }
  set({ ...backup, drafts: Object.fromEntries(backup.drafts.map((d) => [d.id, d])) })
  return backup.attempts.length
}
