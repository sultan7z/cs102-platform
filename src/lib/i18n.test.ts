import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { phrases } from '../../content/arabic.ts'
import { compileErrors } from '../../content/compile-errors.ts'
import { assessments, gradeParts, outline } from '../../content/course.ts'
import { legend } from '../../content/diagrams.ts'
import { catalog, entries } from '../../content/visualizer/catalog.ts'
import { topicGuides } from '../../content/guide-to-topics.ts'
import { topics } from '../../content/index.ts'
import { project } from '../../content/project.ts'
import { runtimeErrors } from '../../content/runtime-errors.ts'
import { FAILURES } from '../java/failures.ts'
import { ar } from './ar.ts'
import { KINDS } from './exam.ts'
import { translator } from './i18n.tsx'
import { ACTIONS, LEVELS, PART_NAMES } from './links.ts'
import { ERRORS } from './errors.ts'
import { ROLES } from './session.ts'
import { ADVICE } from '../ui/Advice.tsx'
import { BANDS, LIMITS, PART_TEXTS } from '../ui/Readiness.tsx'
import { CONFIDENCE, STANDING } from '../ui/Standing.tsx'
import { REASONS } from '../pages/ReviewPage.tsx'
import { LEGEND } from '../pages/SkillsPage.tsx'
import { COPIES, EVENTS, MOVING } from '../visualizer/describe.ts'

const root = new URL('..', import.meta.url).pathname
const sources = (readdirSync(root, { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f) && !f.includes('.test.')).map((f) => readFileSync(root + f, 'utf8'))

/** Every text in the code that goes through t('...'), and labels that are kept in lists. */
const inCode = sources.flatMap((s) => [
  ...[...s.matchAll(/\bt\('((?:[^'\\]|\\.)*)'/g)].map((m) => m[1].replace(/\\'/g, "'")),
  ...[...s.matchAll(/\bt\("([^"]*)"/g)].map((m) => m[1]),
  ...[...s.matchAll(/label: '([^']*)', icon/g)].map((m) => m[1]),
  ...[...s.matchAll(/new BackupError\((?:'([^']*)'|"([^"]*)")/g)].map((m) => m[1] ?? m[2]),
])
const lists = [...Object.values(ACTIONS), ...Object.values(PART_NAMES), ...Object.values(LEVELS), ...KINDS.map((k) => k[2]), ...Object.values(FAILURES).flat(),
  ...[ERRORS, ROLES, ADVICE, BANDS, LIMITS, PART_TEXTS, CONFIDENCE, STANDING, REASONS, EVENTS, COPIES, MOVING].flatMap((x): string[] => Object.values(x)), ...LEGEND.map((l) => l[1])]

const inContent = [
  ...[...Object.values(compileErrors), ...Object.values(runtimeErrors)].map((e) => e.title),
  ...outline.flatMap((o) => [o.weeks, o.summary]),
  ...assessments.flatMap((a) => [a.title, a.timeNote]),
  ...gradeParts.map((p) => p.title),
  ...topics.flatMap((t) => [...t.lesson.sections.map((s) => s.title), t.lesson.example.title, ...t.guide ? [t.guide.title, ...t.guide.steps.map((s) => s.ask), ...t.guide.cards.map((c) => c.facts)] : []]),
  ...[...catalog, ...entries].map((e) => e.title),
  ...legend.flatMap((l) => [l.title, ...(l.signs ?? []).map((s) => s[1])]),
  ...project.flatMap((p) => [p.title, ...(p.notes ?? []).flatMap((n) => [n.label, ...n.hint ? [n.hint] : []]), ...(p.checks ?? []).map((c) => c.text)]),
]
const names = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join()

describe('Arabic interface', () => {
  it('has a translation for every text in the code', () => expect([...new Set([...inCode, ...lists])].filter((k) => !ar[k])).toEqual([]))
  it('has a translation for every title in the content', () => expect([...new Set(inContent)].filter((k) => !phrases[k] && !ar[k])).toEqual([]))
  it('keeps the placeholders', () => expect(Object.entries({ ...ar, ...phrases }).filter(([k, v]) => names(k) !== names(v))).toEqual([]))
  it('has no unused translations', () => {
    const all = sources.join('\n')
    const used = new Set([...inCode, ...lists, ...inContent])
    expect([...Object.keys(ar), ...Object.keys(phrases)].filter((k) => !used.has(k) && !all.includes(`'${k.replace(/'/g, "\\'")}'`))).toEqual([])
  })
  it('uses the Arabic plural forms', () => {
    const t = translator('ar')
    expect([1, 2, 3, 11, 100].map((n) => t.count(n, 'day'))).toEqual(['يوم واحد', 'يومان', '3 أيام', '11 يومًا', '100 يوم'])
    expect(translator('en').count(1, 'day')).toBe('1 day')
  })
  it('uses Gregorian dates with the digits of the code', () => expect(translator('ar').date('2027-01-06T08:00:00+03:00', { day: 'numeric', month: 'long' })).toBe('6 يناير'))
})

describe('topic guides', () => {
  it('describe every topic and need only earlier ones', () => {
    outline.forEach((o, i) => {
      expect(topicGuides[o.id].goals.length).toBeGreaterThanOrEqual(3)
      for (const need of topicGuides[o.id].needs) expect(outline.slice(0, i).map((x) => x.id)).toContain(need)
    })
  })
})
