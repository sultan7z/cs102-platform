import { outline } from '../../content/course.ts'
import type { Level, Topic } from '../../content/types.ts'
import { allQuestions, topicContent } from './content.ts'
import { latest, type Suggestion } from './progress.ts'
import type { Attempt } from './store.ts'

export interface Step { path: string; group: string; title: string; ids: string[]; level?: Level }

/** Everything in a topic, in the order in which a student goes through it. */
export function stepsOf(topic: Topic): Step[] {
  const path = (rest: string) => `t/${topic.id}/${rest}`
  const items = (group: string, kind: string, list: { id: string; title: string; level: Level }[]) =>
    list.map((i) => ({ path: path(`${kind}/${i.id}`), group, title: i.title, ids: [i.id], level: i.level }))
  return [
    { path: path('lesson'), group: 'Learn', title: 'Lesson', ids: ['lesson'] },
    ...(topic.guide ? [{ path: path('guide'), group: 'Learn', title: topic.guide.title, ids: topic.guide.quiz.map((q) => q.id) }] : []),
    { path: path('question'), group: 'Learn', title: 'Quiz', ids: allQuestions(topic).map((q) => q.id) },
    ...items('Write the output', 'trace', topic.traces),
    ...items('Find the bug', 'bug', topic.bugs),
    ...items('Write code', 'problem', topic.problems),
  ]
}

export interface Progress { done: number; total: number; wrong: boolean }

export function stepProgress(topic: Topic, attempts: Attempt[]) {
  const last = latest(attempts)
  return (step: Step): Progress => {
    const results = step.ids.map((id) => last.get(`${topic.id}/${id}`)?.correct)
    return { done: results.filter(Boolean).length, total: results.length, wrong: results.includes(false) }
  }
}

/** The step after this one. After the last step of a topic comes the next topic. */
export function stepAfter(topic: Topic, path: string): { path: string; title: string } | undefined {
  const steps = stepsOf(topic)
  const next = steps[steps.findIndex((s) => s.path === path) + 1]
  if (next) return next
  const following = outline.slice(outline.findIndex((t) => t.id === topic.id) + 1).find((t) => topicContent(t.id))
  return following && { path: `t/${following.id}`, title: following.title }
}

export function stepOf(s: Suggestion): Step {
  const path = `t/${s.topic}/${s.kind}${s.item && ['trace', 'bug', 'problem'].includes(s.kind) ? `/${s.item}` : ''}`
  return stepsOf(topicContent(s.topic)!).find((step) => step.path === path)!
}
