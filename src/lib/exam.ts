import type { Topic } from '../../content/types.ts'
import { bugFacts, itemsOf, topicContent, traceFacts, type Item } from './content.ts'
import { compareOutput } from './progress.ts'
import type { Exam, ExamChoice, ExamItem } from './store.ts'

export const POINTS: Record<ExamItem['kind'], number> = { question: 1, trace: 2, bug: 1, problem: 4 }
export const KINDS = [['questions', 'question', 'Multiple choice'], ['traces', 'trace', 'Write the output'], ['bugs', 'bug', 'Find the bug'], ['problems', 'problem', 'Write code']] as const
export const WEAK = 0.7
const SHORT_EXAM_MINUTES = 30

export const endsAt = (exam: Exam) => exam.startedAt + exam.minutes * 60_000

/** Spreads points over the topics as evenly as the mix allows. Items from earlier exams are used last. */
export function pickItems(choice: ExamChoice, topics: Topic[], seen: Set<string>, random = Math.random): ExamItem[] {
  const pool = topics.flatMap(itemsOf)
    .filter((i) => i.kind !== 'problem' || choice.minutes > SHORT_EXAM_MINUTES || i.item.level !== 'exam')
    .map((i) => ({ ...i, order: random() + (seen.has(`${i.topic}/${i.item.id}`) ? 1 : 0) }))
    .sort((a, b) => a.order - b.order)
  const load = new Map(topics.map((t) => [t.id, random() * 0.5]))
  const picked: ExamItem[] = []
  for (const [count, kind] of [...KINDS].reverse()) {
    for (let n = 0; n < choice.mix[count]; n++) {
      const free = pool.filter((i) => i.kind === kind && !picked.some((p) => p.topic === i.topic && p.item === i.item.id))
      const least = Math.min(...free.map((i) => load.get(i.topic)!))
      const next = free.find((i) => load.get(i.topic) === least)
      if (!next) break
      load.set(next.topic, least + POINTS[kind])
      picked.push({ kind, topic: next.topic, item: next.item.id, points: POINTS[kind] })
    }
  }
  return picked.reverse()
}

export const contentOf = ({ kind, topic, item }: ExamItem) => itemsOf(topicContent(topic)!).find((i) => i.kind === kind && i.item.id === item) as Item

const half = (n: number) => Math.round(n * 2) / 2

/** Grades everything except code, which needs Java. */
export function gradeItem(entry: ExamItem): ExamItem {
  const content = contentOf(entry)
  const given = entry.answer ?? ''
  if (content.kind === 'question') return { ...entry, score: given !== '' && +given === content.item.answer ? entry.points : 0 }
  if (content.kind === 'trace') {
    const { lines } = compareOutput(traceFacts(entry.topic, entry.item).output, given)
    const right = lines.filter((l) => l.same).length
    return { ...entry, score: half((entry.points * right) / lines.length), detail: `${right} of ${lines.length} lines right` }
  }
  if (content.kind === 'bug') {
    const { file, line } = bugFacts(entry.topic, entry.item)
    return { ...entry, score: given === `${file}:${line}` ? entry.points : 0 }
  }
  return entry
}

export const codeScore = (entry: ExamItem, passed: number, total: number): ExamItem => ({ ...entry, score: half((entry.points * passed) / total), detail: `${passed} of ${total} tests passed` })

export function summary(exam: Exam) {
  const graded = exam.items.filter((i) => i.score !== undefined)
  const sum = (items: ExamItem[], key: 'score' | 'points') => items.reduce((n, i) => n + i[key]!, 0)
  const topics = [...new Set(graded.map((i) => i.topic))].map((topic) => {
    const own = graded.filter((i) => i.topic === topic)
    return { topic, score: sum(own, 'score'), points: sum(own, 'points'), share: sum(own, 'score') / sum(own, 'points') }
  }).sort((a, b) => a.share - b.share)
  return { score: sum(graded, 'score'), points: sum(graded, 'points'), topics, ungraded: exam.items.length - graded.length }
}
