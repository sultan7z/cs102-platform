import type { Item } from './content.ts'
import { guideItems, itemsOf, topicContent } from './content.ts'
import { riyadhDay } from './progress.ts'
import type { Attempt } from './store.ts'

/** Days to wait before each review. Every right answer on time moves to the next wait, and a wrong one starts over. */
export const WAITS = [1, 3, 7, 14]

export interface Review { key: string; content: Item; misses: number; stage: number; due: number }

/** Test runs are part of writing code, so only the last run of a day counts as that day's answer. */
const lastOfDay = (all: Attempt[]) => all.filter((a, i) => a.kind !== 'problem' || !all[i + 1] || riyadhDay(all[i + 1].at) !== riyadhDay(a.at))

/** Builds the notebook from the saved answers. An item leaves after a right answer at the last stage. */
export function notebook(attempts: Attempt[]): Review[] {
  const byItem = new Map<string, Attempt[]>()
  for (const a of attempts) {
    const key = `${a.topic}/${a.kind}/${a.item}`
    if (a.kind !== 'lesson') byItem.set(key, [...byItem.get(key) ?? [], a])
  }
  const reviews: Review[] = []
  for (const [key, all] of byItem) {
    const topic = topicContent(all[0].topic)
    const content = topic && [...itemsOf(topic), ...guideItems(topic)].find((i) => i.kind === all[0].kind && i.item.id === all[0].item)
    if (!content) continue
    let review: Review | undefined
    let misses = 0
    for (const a of lastOfDay([...all].sort((x, y) => x.at - y.at))) {
      const day = riyadhDay(a.at)
      if (!a.correct) {
        misses++
        review = { key, content, misses, stage: 0, due: day + WAITS[0] }
      } else if (review && day >= review.due) {
        const stage = review.stage + 1
        review = stage < WAITS.length ? { ...review, stage, due: day + WAITS[stage] } : undefined
      }
    }
    if (review) reviews.push(review)
  }
  return reviews.sort((a, b) => a.due - b.due || b.misses - a.misses)
}

export const dueNow = (reviews: Review[], now: number) => reviews.filter((r) => r.due <= riyadhDay(now))
/** The last statement of the program, because many questions share the same prompt. */
export const clueOf = ({ kind, item }: Item) => (kind === 'question' ? item.code?.split('\n').map((l) => l.trim()).filter((l) => /\w/.test(l)).at(-1) : undefined)
export const titleOf = ({ item }: Item) => ('title' in item ? item.title : item.prompt)
