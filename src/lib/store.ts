import { openDB, type IDBPDatabase } from 'idb'
import { useSyncExternalStore } from 'react'
import type { Assessment } from '../../content/course.ts'
import { attempt as attemptCheck, BACKUP_FORMAT, BackupError, draft as draftCheck, exam as examCheck, LEARNING_VERSION, passes, readBackup, session as sessionCheck, settingChecks, type Stored } from './backup.ts'
import { stampOld } from './migrate.ts'

export type Kind = 'lesson' | 'question' | 'trace' | 'bug' | 'problem'

export interface Attempt {
  key?: number
  /** When it was answered. For an exam this is its end, however late the code was graded. */
  at: number
  kind: Kind
  topic: string
  item: string
  correct: boolean
  given?: string
  exam?: string
  /** Everything below exists since Phase 2. Missing means that nobody recorded it, and never that it was zero. */
  id?: string
  /** Hints of a problem that were open at that moment, or before it when there is a `hinted`. */
  hints?: number
  /** The hints were not open during the answer. Then this says when one was opened last. */
  hinted?: number
  /** When the solution of the problem was last open before this answer. */
  shown?: number
  /** The same code had already passed, so this run shows nothing new. */
  again?: boolean
  /** Active time on this exercise since the last answer to it, an estimate. */
  seconds?: number
  /** When it was saved, if that was later than `at`. */
  graded?: number
  /** Kind of mistake, one of `ERRORS` in errors.ts. */
  error?: string
  /** Answered as a repeat that was due. */
  review?: boolean
  /** Id of the study session. */
  session?: string
}

/**
 * `tried` holds a fingerprint of each different version that was run. `seen` is when the solution was opened first, `looked` when it was open last.
 * `hinted` is when a hint was opened last. `passed` is when this code passed all tests. Starting over sets it to 0.
 */
export interface Draft { id: string; files: Record<string, string>; hints: number; hinted?: number; tried: string[]; seen?: number; looked?: number; passed?: number }

export interface ExamItem {
  kind: Exclude<Kind, 'lesson'>
  topic: string
  item: string
  points: number
  /** Option number, typed output, or "File.java:line". */
  answer?: string
  files?: Record<string, string>
  /** Help for a problem that was known when the exam ended, so that nothing later can change it. Missing in exams of older versions. */
  help?: Pick<Attempt, 'hints' | 'hinted' | 'shown'>
  /** Missing until the item is graded. */
  score?: number
  detail?: string
}

export interface Exam { id: string; preset: string; startedAt: number; minutes: number; items: ExamItem[]; finishedAt?: number }

export interface ExamChoice { minutes: number; covers: string[]; mix: { questions: number; traces: number; bugs: number; problems: number } }

/** An assessment that the student added, such as a lab test. */
export type CustomAssessment = Pick<Assessment, 'id' | 'title' | 'start' | 'covers' | 'mix' | 'minutes'>

/** One step of a study session. A section is a part of a lesson, and its `item` is the number of the part. */
export interface StudyStep { role: string; topic: string; kind: Kind | 'section'; item: string; concept?: string; minutes: number; state?: 'done' | 'skipped' }
export interface StudySession { id: string; startedAt: number; minutes: number; steps: StudyStep[]; seconds: number; endedAt?: number }

/** What Phase 2 saves beside the answers. */
export interface Learning {
  version: number
  sessions: StudySession[]
  /** Recommendations the student did not want, with the day. */
  skipped: Record<string, number>
  /** Parts of an imported file that this version does not know. An export has them again. */
  other?: Record<string, unknown>
}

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
  /** Minutes of a study session, as chosen last. */
  minutes?: number
  custom?: CustomAssessment[]
  /** Text size of the code editor in pixels. */
  codeSize?: number
  /** The side bar shows only icons. */
  rail?: boolean
  /** Width of the task and of the result in the code workspace, in percent. */
  panes?: { task: number; result: number }
}

/** What a recovery copy holds, without its content. */
export interface Recovery { savedAt: number; attempts: number; drafts: number; exams: number; why?: 'update' }

export interface State {
  ready: boolean
  attempts: Attempt[]
  drafts: Record<string, Draft>
  exams: Exam[]
  settings: Settings
  learning: Learning
  /** Another tab replaced the progress. This page must load again, and until then it saves nothing. */
  stale?: boolean
  /** Copies of what an import or a restore replaced, newest first. */
  recovery: Recovery[]
  /** Saved entries that this version can't read. They stay in the database but are not shown. */
  unreadable: number
  storageError?: string
}

const DEFAULTS: Settings = { language: 'en', suggestions: true, presets: {}, grades: {}, goal: 90, plan: { done: [], notes: {} } }
export const DAILY = { default: 10, min: 1, max: 60 }
export const CODE_SIZE = { default: 14, min: 12, max: 22 }
export const SESSION = { default: 30, min: 5, max: 180 }
const EMPTY: Learning = { version: LEARNING_VERSION, sessions: [], skipped: {} }
const RECOVERY = 'recovery'
const LEARNING = 'learning'
/** Changes whenever all progress is replaced, so that a tab with the old progress can notice it. */
const EPOCH = 'epoch'
const KEEP_SESSIONS = 40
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
    minutes: within(stored.minutes, SESSION.min, SESSION.max),
    custom: Array.isArray(stored.custom) ? stored.custom.filter((c) => passes(settingChecks.custom, [c])) : undefined,
    codeSize: within(stored.codeSize, CODE_SIZE.min, CODE_SIZE.max),
    rail: stored.rail === true || undefined,
    panes: panes && within(panes.task, 10, 60) && within(panes.result, 10, 60) ? panes : undefined,
  }
}

let state: State = { ready: false, attempts: [], drafts: {}, exams: [], settings: DEFAULTS, learning: EMPTY, recovery: [], unreadable: 0 }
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

/** A record of a newer version is not touched. Its sessions are not shown, because this version can't know what they mean. */
const readLearning = (stored: Learning = EMPTY): Learning => (stored.version > LEARNING_VERSION
  ? { ...EMPTY, version: stored.version }
  : { ...stored, version: LEARNING_VERSION, sessions: (stored.sessions ?? []).filter((x) => passes(sessionCheck, x)), skipped: stored.skipped ?? {} })

let epoch = 0
/** This page is replacing all progress. What it shows until the end is the old one. */
let replacing = false
/** How often this page saved something, how often it read everything, and which reading it shows. */
let saves = 0
let reads = 0
let shown = 0

/** Which progress this page shows. Work that waits for Java takes it at the start, because an import can replace everything meanwhile. */
export const progressId = () => epoch

/** Oldest first. The code of an exam may be graded after newer answers were saved. */
const inOrder = (all: Attempt[]) => (all.every((a, i) => !i || all[i - 1].at <= a.at) ? all : [...all].sort((a, b) => a.at - b.at))

/**
 * Shows what the database holds. An entry that would break a page is left out, but not deleted.
 * Everything is read in one transaction, so an import of another tab is in all of it or in nothing.
 * A page that is open never changes to other progress here, because its screen can still hold old code. It must load again.
 */
async function load(from: IDBPDatabase): Promise<void> {
  const [savesBefore, mine] = [saves, ++reads]
  const tx = from.transaction(STORES)
  tx.done.catch(() => {})
  const [a, d, e, s] = STORES.map((name) => tx.objectStore(name))
  const [attempts, drafts, exams, settings, copies = [], learning, now = 0] = await Promise.all([a.getAll(), d.getAll(), e.getAll(), s.get('main'), s.get(RECOVERY), s.get(LEARNING), s.get(EPOCH)])
  // Somebody replaced everything, or a later reading was faster.
  if (state.stale || mine < shown) return
  // The student did something meanwhile, which this reading does not have.
  if (savesBefore !== saves) return load(from)
  if (state.ready && !replacing) {
    if (now !== epoch) return set({ stale: true })
    // Without space for saving, only this page has the newest answers.
    if (state.storageError) return
  }
  shown = mine
  const good = { attempts: inOrder(attempts.filter((a) => passes(attemptCheck, a))), drafts: drafts.filter((d) => passes(draftCheck, d)), exams: exams.filter((e) => passes(examCheck, e)) }
  epoch = now
  set({
    ...good,
    drafts: Object.fromEntries(good.drafts.map((d: Draft) => [d.id, d])),
    settings: readSettings(settings ?? firstVisit()),
    learning: readLearning(learning),
    recovery: copies.map((c: Copy) => ({ savedAt: c.savedAt, attempts: c.attempts.length, drafts: c.drafts.length, exams: c.exams.length, why: c.why })),
    unreadable: attempts.length + drafts.length + exams.length - good.attempts.length - good.drafts.length - good.exams.length,
  })
}

/**
 * Prepares the data of an older version once. It only adds what the drafts prove, after a recovery copy, in one transaction.
 * When it fails nothing changed, the app works without the additions, and the next start tries again.
 */
async function migrate(to: IDBPDatabase) {
  if (await to.get('settings', LEARNING)) return
  const tx = to.transaction(STORES, 'readwrite')
  tx.done.catch(() => {})
  try {
    const [attempts, drafts, exams, settings] = STORES.map((name) => tx.objectStore(name))
    // Another tab may have done it, or imported something, since the check above.
    if (await settings.get(LEARNING)) return await tx.done
    const now: Stored = { attempts: await attempts.getAll(), drafts: await drafts.getAll(), exams: await exams.getAll(), settings: await settings.get('main') }
    if (now.attempts.length || now.drafts.length || now.exams.length) {
      const copies: Copy[] = await settings.get(RECOVERY) ?? []
      const savedAt = Math.max(Date.now(), ...copies.map((c) => c.savedAt + 1))
      await settings.put([{ savedAt, why: 'update', ...now }, ...copies], RECOVERY)
      for (const a of stampOld(now.attempts, now.drafts)) await attempts.put(a)
    }
    await settings.put(EMPTY, LEARNING)
    await tx.done
  } catch {
    try { tx.abort() } catch { /* It has already ended. */ }
  }
}

export async function openStore() {
  set({ ready: false, stale: false })
  try {
    db = await openDB('cs102', 1, {
      upgrade(d) {
        d.createObjectStore('attempts', { keyPath: 'key', autoIncrement: true })
        d.createObjectStore('drafts', { keyPath: 'id' })
        d.createObjectStore('exams', { keyPath: 'id' })
        d.createObjectStore('settings')
      },
    })
    // Before anything is read, so that no message about a replacement is missed.
    listen(db)
    await migrate(db)
    await load(db)
    set({ ready: true, storageError: undefined })
    void navigator.storage?.persist?.()
  } catch (e) {
    set({ ready: true, storageError: e instanceof Error ? e.message : String(e) })
  }
}

/** Tells the other tabs of this browser what happened. It never leaves the device. */
let channel: BroadcastChannel | undefined
let refresh: ReturnType<typeof setTimeout> | undefined
function listen(to: IDBPDatabase) {
  if (typeof document === 'undefined' || typeof BroadcastChannel === 'undefined' || channel) return
  channel = new BroadcastChannel('cs102')
  channel.onmessage = ({ data }) => {
    if (data === 'replaced') return set({ stale: true })
    clearTimeout(refresh)
    refresh = setTimeout(() => { if (!state.stale) void load(to) }, 300)
  }
}

interface Store { put: (value: unknown, key?: string) => Promise<unknown>; get: (key: string) => Promise<unknown> }

/**
 * Saves one change, completely or not at all. The same transaction checks that nobody replaced all progress in the meantime.
 * This also protects against a tab that slept and never got the message of the other one.
 * `write` returns false when another tab was faster. Then this one shows what is saved.
 */
async function save(names: (typeof STORES)[number][], write: (...stores: Store[]) => Promise<unknown>) {
  const mine = epoch
  if (!db || state.stale) return
  saves++
  try {
    const tx = db.transaction([...new Set([...names, 'settings'])], 'readwrite')
    tx.done.catch(() => {})
    if ((await tx.objectStore('settings').get(EPOCH) ?? 0) !== mine) {
      tx.abort()
      // After an import of this page the new progress is already here, or comes at once.
      if (mine === epoch && !replacing) set({ stale: true })
      return
    }
    const behind = await write(...names.map((name) => tx.objectStore(name))) === false
    await tx.done
    if (behind) return await load(db)
    channel?.postMessage('changed')
  } catch (e) {
    set({ storageError: e instanceof Error ? e.message : String(e) })
  }
}

const newId = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`

export type NewAttempt = Omit<Attempt, 'at' | 'graded' | 'id' | 'key'>
function complete(attempt: NewAttempt, at?: number): Attempt {
  const now = Date.now()
  const known = Object.fromEntries(Object.entries(attempt).filter(([, v]) => v !== undefined)) as NewAttempt
  return { ...known, at: at ?? now, ...(at !== undefined && at < now && { graded: now }), id: newId() }
}

export function addAttempt(attempt: NewAttempt) {
  const full = complete(attempt)
  set({ attempts: inOrder([...state.attempts, full]) })
  void save(['attempts'], (store) => store.put(full))
}

export function saveDraft(draft: Draft) {
  set({ drafts: { ...state.drafts, [draft.id]: draft } })
  void save(['drafts'], (store) => store.put(draft))
}

const withExam = (exam: Exam) => [...state.exams.filter((e) => e.id !== exam.id), exam].sort((a, b) => a.startedAt - b.startedAt)

/** Saves an exam that is being written. A page that was left open can not open a closed exam again. */
export function saveExam(exam: Exam) {
  set({ exams: withExam(exam) })
  void save(['exams'], async (store) => {
    const saved = await store.get(exam.id) as Exam | undefined
    return !(saved?.finishedAt && !exam.finishedAt) && store.put(exam)
  })
}

/**
 * Changes an exam and saves the answers that belong to the change, both or neither. The answers get the time when the exam ended.
 * `change` runs on what this page knows and again on what is saved. It returns nothing when it does not fit, for example because somebody has already done it.
 * `from` is the progress that the change belongs to. In any other one nothing happens.
 */
export function updateExam(id: string, change: (saved: Exam) => Exam | undefined, answers: NewAttempt[] = [], from = epoch) {
  if (from !== epoch || state.stale) return
  const known = state.exams.find((e) => e.id === id)
  const next = known && change(known)
  if (!next) return
  // An older version saved an answer before its grade, so it can be there alone.
  const there = new Set(state.attempts.filter((a) => a.exam === id).map((a) => `${a.topic}/${a.item}`))
  const added = answers.filter((a) => !there.has(`${a.topic}/${a.item}`)).map((a) => complete({ ...a, exam: id }, next.finishedAt))
  set({ exams: withExam(next), attempts: inOrder([...state.attempts, ...added]) })
  void save(['exams', 'attempts'], async (exams, attempts) => {
    const saved = await exams.get(id) as Exam | undefined
    // Closing an exam also saves one that could not be saved before. A grade never brings one back.
    const now = saved ? change(saved) : known.finishedAt ? undefined : next
    if (!now) return false
    await exams.put(now)
    for (const a of added) await attempts.put(a)
  })
}

export function saveSettings(patch: Partial<Settings>) {
  const settings = { ...state.settings, ...patch }
  set({ settings })
  void save(['settings'], (store) => store.put(settings, 'main'))
}

export function saveLearning(patch: Partial<Pick<Learning, 'sessions' | 'skipped'>>) {
  const learning = { ...state.learning, ...patch }
  learning.sessions = learning.sessions.slice(-KEEP_SESSIONS)
  set({ learning })
  if (learning.version <= LEARNING_VERSION) void save(['settings'], (store) => store.put(learning, LEARNING))
}

export function exportProgress() {
  const { attempts, drafts, exams, settings, learning: { other, ...learning } } = state
  const used = learning.sessions.length > 0 || Object.keys(learning.skipped).length > 0
  // An answer from an exam that can't be read is still an answer, but the file must not point to an exam it does not have.
  const data = attempts.map(({ key: _, exam, ...rest }) => (exam === undefined || !exams.some((e) => e.id === exam) ? rest : { ...rest, exam }))
  return JSON.stringify({ ...other, format: BACKUP_FORMAT, version: 1, savedAt: new Date().toISOString(), attempts: data, drafts: Object.values(drafts), exams, settings, ...(used && { learning }) }, null, 1)
}

/**
 * The text of a backup file with what is saved now, also by other tabs. When another tab has replaced the progress there is no text, and this page loads again.
 * If the database can't be read, what this page knows is still better than no backup.
 */
export async function freshBackup() {
  try { if (db) await load(db) } catch { /* See above. */ }
  return state.stale ? undefined : exportProgress()
}

interface Copy extends Stored { savedAt: number; why?: 'update' }
/** The settings without everything that only says the default, so that two of them can be compared. */
function customised(stored: Partial<Settings>) {
  const { ui = 'en', theme = 'system', daily = DAILY.default, codeSize = CODE_SIZE.default, ...rest } = readSettings(stored)
  return Object.fromEntries(Object.entries({ ui, theme, daily, codeSize, ...rest }).filter(([, v]) => v !== undefined))
}
const sorted = (v: unknown): unknown => (typeof v === 'object' && v !== null && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1)).map(([key, x]) => [key, sorted(x)])) : v)
const sameSettings = (a: Partial<Settings>, b: Partial<Settings>) => JSON.stringify(sorted(customised(a))) === JSON.stringify(sorted(customised(b)))

/** Any answer, any code, and any setting that somebody changed. Only a device nobody has used yet has nothing to lose. */
const worthKeeping = ({ attempts, drafts, exams, settings, learning }: Stored) => !!(attempts.length || drafts.length || exams.length || learning?.sessions.length || learning?.other || (settings && !sameSettings(settings, firstVisit())))

/**
 * Puts other progress in place of the current one. The current one is first saved as a recovery copy.
 * Everything is one transaction: when the copy or anything after it can't be saved, the database stays as it was.
 */
async function replaceWith(choose: (copies: Copy[]) => { next: Stored; others: Copy[] }) {
  if (!db) throw new BackupError("Progress can't be saved on this device, so nothing was replaced.")
  replacing = true
  try { await replaceAll(db, choose) } finally { replacing = false }
}

async function replaceAll(db: IDBPDatabase, choose: (copies: Copy[]) => { next: Stored; others: Copy[] }) {
  const tx = db.transaction(STORES, 'readwrite')
  tx.done.catch(() => {})
  const [attempts, drafts, exams, settings] = STORES.map((name) => tx.objectStore(name))
  try {
    const now: Stored = { attempts: await attempts.getAll(), drafts: await drafts.getAll(), exams: await exams.getAll(), settings: await settings.get('main'), learning: await settings.get(LEARNING) }
    const copies: Copy[] = await settings.get(RECOVERY) ?? []
    const { next, others } = choose(copies)
    const savedAt = Math.max(Date.now(), ...copies.map((c) => c.savedAt + 1))
    // Never the same twice, also when there was nothing to copy.
    const epochNow = Math.max(savedAt, (await settings.get(EPOCH) ?? 0) + 1)
    await settings.put((worthKeeping(now) ? [{ savedAt, ...now }, ...others] : others).slice(0, KEEP_COPIES), RECOVERY)
    await Promise.all([attempts.clear(), drafts.clear(), exams.clear()])
    await Promise.all([...next.attempts.map((a) => attempts.add(a)), ...next.drafts.map((d) => drafts.put(d)), ...next.exams.map((e) => exams.put(e)), settings.put(next.settings, 'main'), settings.put(next.learning ?? EMPTY, LEARNING), settings.put(epochNow, EPOCH)])
    await tx.done
  } catch (e) {
    try { tx.abort() } catch { /* It has already ended. */ }
    if (e instanceof BackupError) throw e
    throw new BackupError('The recovery copy or the new progress could not be saved, so nothing was changed. This device may be out of space.')
  }
  channel?.postMessage('replaced')
  await load(db)
}

/** Replaces all progress with the backup, or changes nothing if the file is not valid. */
export async function importProgress(text: string) {
  const { attempts, drafts, exams, settings, learning } = readBackup(text)
  const { ui, theme, daily, codeSize, rail, panes, minutes } = state.settings
  const stamped = stampOld(attempts, drafts)
  // Backups of the first version know nothing about the look, so it stays as it is on this device.
  await replaceWith((copies) => ({ next: { attempts: stamped, drafts, exams, learning, settings: readSettings({ ui, theme, daily, codeSize, rail, panes, minutes, ...settings }) }, others: copies }))
  return attempts.length
}

/** Brings back a recovery copy. What it replaces becomes a recovery copy too, so this can also be undone. */
export async function restoreProgress(savedAt: number) {
  await replaceWith((copies) => {
    const next = copies.find((c) => c.savedAt === savedAt)
    if (!next) throw new BackupError('This recovery copy is no longer there, so nothing was changed.')
    // A copy from before the update gets the same additions as old answers that were already here.
    return { next: { ...next, attempts: stampOld(next.attempts, next.drafts) }, others: copies.filter((c) => c !== next) }
  })
  return state.attempts.length
}
