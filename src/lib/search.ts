import { outline } from '../../content/course.ts'
import { allQuestions, topicContent } from './content.ts'
import type { T } from './i18n.tsx'
import { LEVELS, PART_NAMES } from './links.ts'
import type { Kind } from './store.ts'

export interface Hit { href: string; title: string; note: string; kind: Kind | 'topic' | 'page'; text: string }

const PAGES = [['', 'Today'], ['topics', 'Path'], ['review', 'Mistakes'], ['exam', 'Exams'], ['visualizer', 'Visualizer'], ['project', 'Course project'], ['diagrams', 'Class diagrams'], ['settings', 'Settings']]

/** Ignores case, Arabic vowel signs and the different forms of alef, so both spellings are found. */
const plain = (s: string) => s.toLowerCase().replace(/[\u064b-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')

/** Everything that can be opened directly. English titles are always searchable, also in Arabic. */
export function searchIndex(t: T): Hit[] {
  const hit = (kind: Hit['kind'], href: string, title: string, note: string, more = '') => ({ kind, href, title: t(title), note, text: plain(`${title} ${t(title)} ${note} ${more}`) })
  const pages = PAGES.map(([path, label]) => hit('page', `#/${path}`, label, t('Page')))
  const topics = outline.flatMap((info) => {
    const topic = topicContent(info.id)
    if (!topic) return []
    const base = `#/t/${info.id}`
    const item = (kind: 'trace' | 'bug' | 'problem') => ({ id, title, level }: { id: string; title: string; level: keyof typeof LEVELS }) => hit(kind, `${base}/${kind}/${id}`, title, `${info.title}, ${t(LEVELS[level])}`, t(PART_NAMES[kind]))
    return [
      hit('topic', base, info.title, t(info.summary), info.summary),
      ...topic.lesson.sections.map((s, i) => hit('lesson', `${base}/lesson/${i + 1}`, s.title, info.title, t(PART_NAMES.lesson))),
      ...topic.guide ? [hit('lesson', `${base}/guide`, topic.guide.title, info.title, topic.guide.cards.map((c) => c.name).join(' '))] : [],
      hit('question', `${base}/question`, info.title, `${t(PART_NAMES.question)}, ${t.count(allQuestions(topic).length, 'question')}`),
      ...topic.traces.map(item('trace')), ...topic.bugs.map(item('bug')), ...topic.problems.map(item('problem')),
    ]
  })
  return [...pages, ...topics]
}

/** Every word must appear. Titles that start with the text come first. */
export function find(index: Hit[], query: string, limit = 30): Hit[] {
  const words = plain(query).split(/\s+/).filter(Boolean)
  if (!words.length) return []
  const whole = plain(query).trim()
  const score = (h: Hit) => (plain(h.title).startsWith(whole) ? 0 : plain(h.title).includes(whole) ? 1 : 2)
  return index.filter((h) => words.every((w) => h.text.includes(w))).map((h, i) => ({ h, s: score(h) + i / 10_000 })).sort((a, b) => a.s - b.s).slice(0, limit).map((x) => x.h)
}
