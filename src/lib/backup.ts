import { assessments, gradeParts } from '../../content/course.ts'
import { topics } from '../../content/index.ts'
import { guideItems, itemsOf } from './content.ts'
import type { Attempt, Draft, Exam, ExamItem, Settings } from './store.ts'

export const BACKUP_FORMAT = 'cs102-progress'

export interface Stored { attempts: Attempt[]; drafts: Draft[]; exams: Exam[]; settings: Partial<Settings> }
export interface Backup extends Stored { savedAt?: number }

/** `message` is an English text that the interface translates. `place` tells where the file is wrong, such as "exams[0].minutes". */
export class BackupError extends Error {
  readonly place?: string
  constructor(message: string, place?: string) {
    super(message)
    this.place = place
  }
}

type Check = (value: unknown, place: string) => void
type Shape = Record<string, Check>

const damaged = (place: string): never => { throw new BackupError('This progress file is damaged, so nothing was changed.', place) }
const unknown = (place: string): never => { throw new BackupError('This file contains something that this version of JavaLab does not know, so nothing was changed. Update the app, then try again.', place) }

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const text: Check = (v, at) => { if (typeof v !== 'string') damaged(at) }
const flag: Check = (v, at) => { if (typeof v !== 'boolean') damaged(at) }
const number = (min: number, max: number): Check => (v, at) => { if (typeof v !== 'number' || !(v >= min && v <= max)) damaged(at) }
const whole = (min: number, max: number): Check => (v, at) => { number(min, max)(v, at); if (!Number.isInteger(v)) damaged(at) }
const oneOf = (...all: string[]): Check => (v, at) => { if (!all.includes(v as string)) damaged(at) }
const optional = (check: Check): Check => (v, at) => { if (v !== undefined) check(v, at) }
const list = (check: Check): Check => (v, at) => { if (!Array.isArray(v)) return damaged(at); v.forEach((x, i) => check(x, `${at}[${i}]`)) }
const record = (check: (key: string) => Check): Check => (v, at) => { if (!isRecord(v)) return damaged(at); for (const [key, x] of Object.entries(v)) check(key)(x, `${at}.${key}`) }
const shape = (fields: Shape): Check => (v, at) => { if (!isRecord(v)) return damaged(at); for (const [key, check] of Object.entries(fields)) check(v[key], at ? `${at}.${key}` : key) }
const unique = (values: unknown[], at: string) => values.forEach((v, i) => { if (values.indexOf(v) !== i) damaged(`${at}[${i}]`) })

export const passes = (check: Check, value: unknown) => {
  try { check(value, ''); return true } catch { return false }
}

/** Starts at 1970, because the clock of a device can be wrong and its answers are still real. */
const time = whole(0, Date.UTC(2100, 0))

const byTopic = new Map(topics.map((t) => [t.id, t]))
/** "topic/kind/item" of everything that can be answered. Ids are never removed, so an unknown one comes from a newer version or a damaged file. */
const answerable = new Set(topics.flatMap((t) => [`${t.id}/lesson/lesson`, ...[...itemsOf(t), ...guideItems(t)].map((i) => `${t.id}/${i.kind}/${i.item.id}`)]))

const files: Check = (v, at) => {
  record((name) => (x, place) => { if (!/^[\w$]+\.java$/.test(name)) damaged(place); text(x, place) })(v, at)
  if (!Object.keys(v as object).length) damaged(at)
}

const attemptShape = shape({ at: time, kind: oneOf('lesson', 'question', 'trace', 'bug', 'problem'), topic: text, item: text, correct: flag, given: optional(text), exam: optional(text) })
export const attempt: Check = (v, at) => {
  attemptShape(v, at)
  const { topic, kind, item } = v as Attempt
  if (!answerable.has(`${topic}/${kind}/${item}`)) unknown(at)
}

const draftShape = shape({ id: text, files, hints: whole(0, 50), tried: list(text), seen: optional(time) })
/** "topic/p1", "topic/example", or "review/topic/problem/p1/2-0" for a repeat from the mistakes notebook. */
export const draft: Check = (v, at) => {
  draftShape(v, at)
  const [, topic, item] = /^(?:review\/)?([\w-]+)\/(?:problem\/)?([\w-]+)(?:\/\d+-\d+)?$/.exec((v as Draft).id) ?? damaged(`${at}.id`)
  if (!byTopic.has(topic) || (item !== 'example' && !answerable.has(`${topic}/problem/${item}`))) unknown(`${at}.id`)
}

/** An answer must be one that the page can show: an option that exists, or a line of the program. */
const answerFits = ({ kind, topic, item, answer }: ExamItem) => {
  if (answer === undefined || kind === 'trace' || kind === 'problem') return true
  const content = itemsOf(byTopic.get(topic)!).find((i) => i.kind === kind && i.item.id === item)!
  if (content.kind === 'question') return /^\d+$/.test(answer) && +answer < content.item.options.length
  const [, file, line] = /^(.+):(\d+)$/.exec(answer) ?? []
  return content.kind === 'bug' && !!content.item.files[file] && +line >= 1 && +line <= content.item.files[file].split('\n').length
}

const examItem: Check = (v, at) => {
  shape({ kind: oneOf('question', 'trace', 'bug', 'problem'), topic: text, item: text, points: number(0.5, 100), answer: optional(text), files: optional(files), score: optional(number(0, 100)), detail: optional(text) })(v, at)
  const entry = v as ExamItem
  if (!byTopic.has(entry.topic) || !itemsOf(byTopic.get(entry.topic)!).some((i) => i.kind === entry.kind && i.item.id === entry.item)) unknown(at)
  if (entry.score !== undefined && entry.score > entry.points) damaged(`${at}.score`)
  if (!answerFits(entry)) damaged(`${at}.answer`)
}

const MINUTES = whole(1, 600)
export const exam: Check = (v, at) => {
  shape({ id: text, preset: text, startedAt: time, minutes: MINUTES, items: list(examItem), finishedAt: optional(time) })(v, at)
  const { id, preset, finishedAt, items } = v as Exam
  if (!/^[\w-]+$/.test(id)) damaged(`${at}.id`)
  if (!assessments.some((a) => a.id === preset)) unknown(`${at}.preset`)
  if (!items.length) damaged(`${at}.items`)
  if (finishedAt === undefined) return
  // Only code may still wait for its grade, and only when there is code.
  items.forEach((i, n) => { if (i.score === undefined && !(i.kind === 'problem' && i.files)) damaged(`${at}.items[${n}].score`) })
}

const preset: Check = (v, at) => {
  const some = whole(0, 8)
  shape({ minutes: whole(5, 180), covers: list(text), mix: shape({ questions: whole(0, 30), traces: some, bugs: some, problems: some }) })(v, at)
  const { covers } = v as { covers: string[] }
  unique(covers, `${at}.covers`)
  covers.forEach((id, i) => { if (!byTopic.has(id)) unknown(`${at}.covers[${i}]`) })
}

/** All fields are optional, because backups of the first versions do not have them all. Looks such as the theme are repaired by `readSettings`. */
export const settingChecks = {
  language: oneOf('en', 'ar'),
  suggestions: flag,
  presets: record((id) => (v, at) => { if (!assessments.some((a) => a.id === id)) unknown(at); preset(v, at) }),
  grades: record((id) => (v, at) => { const part = gradeParts.find((p) => p.id === id); if (!part) unknown(at); number(0, part!.weight)(v, at) }),
  goal: number(0, 100),
  plan: shape({ done: list(text), notes: record(() => text) }),
} satisfies Shape

const parse = (source: string): unknown => {
  try { return JSON.parse(source) } catch { throw new BackupError('This file is not valid JSON.') }
}

/** Reads a complete backup, or throws a BackupError. It changes nothing. */
export function readBackup(source: string): Backup {
  const data = parse(source)
  if (!isRecord(data) || data.format !== BACKUP_FORMAT) throw new BackupError('This is not a CS102 progress file.')
  if (typeof data.version === 'number' && data.version > 1) throw new BackupError('This file comes from a newer version of JavaLab. Update the app, then try again.')
  if (data.version !== 1) damaged('version')
  shape({
    attempts: list(attempt),
    drafts: list(draft),
    exams: list(exam),
    settings: shape(Object.fromEntries(Object.entries(settingChecks).map(([key, check]) => [key, optional(check)]))),
    savedAt: optional((v, at) => { text(v, at); time(Date.parse(v as string), at) }),
  })(data, '')
  const { attempts, drafts, exams, settings, savedAt } = data as unknown as Stored & { savedAt?: string }
  unique(drafts.map((d) => d.id), 'drafts')
  unique(exams.map((e) => e.id), 'exams')
  attempts.forEach((a, i) => { if (a.exam !== undefined && !exams.some((e) => e.id === a.exam)) damaged(`attempts[${i}].exam`) })
  // The database gives every answer a new key.
  return { attempts: attempts.map(({ key: _, ...a }) => a), drafts, exams, settings, savedAt: savedAt === undefined ? undefined : Date.parse(savedAt) }
}
