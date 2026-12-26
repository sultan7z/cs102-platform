import { conceptMap } from '../../content/concept-map.ts'
import { concepts, type Concept } from '../../content/concepts.ts'
import { topics } from '../../content/index.ts'
import type { Level } from '../../content/types.ts'
import { guideItems, itemsOf, type Item } from './content.ts'

export type ExerciseKind = Item['kind']

/** One exercise with what it trains. `key` is "topic/item", as in the saved answers. */
export interface Exercise {
  key: string
  topic: string
  kind: ExerciseKind
  id: string
  /** Questions have no level of their own. */
  level?: Level
  main: string[]
  also: string[]
  content: Item
}

export const conceptById = new Map(concepts.map((c) => [c.id, c]))
export const conceptInfo = (id: string) => conceptById.get(id)!
export const conceptsOf = (topic: string) => concepts.filter((c) => c.topic === topic)

/** "a b + c" means that a and b are the main concepts and c is only used. */
export const readTags = (tags: string) => {
  const [main = '', also = ''] = tags.split('+')
  const ids = (text: string) => text.split(' ').filter(Boolean)
  return { main: ids(main), also: ids(also) }
}

export const exercises = new Map(topics.flatMap((t) => [...itemsOf(t), ...guideItems(t)]).map((content): [string, Exercise] => {
  const { topic, kind, item } = content
  const key = `${topic}/${item.id}`
  return [key, { key, topic, kind, id: item.id, level: content.kind === 'question' ? undefined : content.item.level, ...readTags(conceptMap[topic]?.[item.id] ?? ''), content }]
}))

const byConcept = new Map(concepts.map((c) => [c.id, { main: [] as Exercise[], also: [] as Exercise[] }]))
for (const e of exercises.values()) {
  for (const id of e.main) byConcept.get(id)?.main.push(e)
  for (const id of e.also) byConcept.get(id)?.also.push(e)
}
/** The exercises of a concept in course order. */
export const exercisesOf = (id: string) => byConcept.get(id)!

/** A lesson part is addressed as "topic/lesson/2". */
export const sectionLink = (c: Concept) => `#/t/${c.topic}/lesson${c.section ? `/${c.section}` : ''}`

/** Everything that can be wrong with a list of concepts and its map. An empty list means that both are sound. */
export function conceptProblems(all: Concept[], map: typeof conceptMap, course: typeof topics) {
  const problems: string[] = []
  const known = new Map(all.map((c) => [c.id, c]))
  const order = new Map(course.map((t, i) => [t.id, i]))
  if (known.size < all.length) problems.push(`duplicate id: ${all.map((c) => c.id).filter((id, i, ids) => ids.indexOf(id) !== i).join(', ')}`)
  for (const c of all) {
    const at = order.get(c.topic)
    const lesson = course[at ?? 0].lesson
    if (at === undefined) problems.push(`${c.id}: unknown topic ${c.topic}`)
    if (c.section !== undefined && !lesson.sections[c.section - 1]) problems.push(`${c.id}: no lesson part ${c.section}`)
    if (new Set(c.needs).size < c.needs.length) problems.push(`${c.id}: the same prerequisite twice`)
    for (const need of c.needs) {
      const first = known.get(need)
      if (!first) problems.push(`${c.id}: unknown prerequisite ${need}`)
      else if (order.get(first.topic)! > at!) problems.push(`${c.id}: prerequisite ${need} is taught later`)
    }
  }
  // A concept is reachable when all its prerequisites are. In a circle none ever is.
  const reached = new Set<string>()
  for (let grew = true; grew;) {
    grew = false
    for (const c of all) if (!reached.has(c.id) && c.needs.every((n) => reached.has(n) || !known.has(n))) { reached.add(c.id); grew = true }
  }
  for (const c of all) if (!reached.has(c.id)) problems.push(`${c.id}: part of a circle, or behind one`)
  const used = new Set<string>()
  for (const t of course) {
    const tags = map[t.id] ?? {}
    const items = [...itemsOf(t), ...guideItems(t)].map((i) => i.item.id)
    for (const id of items) {
      const { main, also } = readTags(tags[id] ?? '')
      if (!main.length) problems.push(`${t.id}/${id}: no main concept`)
      if (new Set([...main, ...also]).size < main.length + also.length) problems.push(`${t.id}/${id}: a concept twice`)
      for (const c of [...main, ...also]) if (!known.has(c)) problems.push(`${t.id}/${id}: unknown concept ${c}`)
      main.forEach((c) => used.add(c))
    }
    for (const id of Object.keys(tags)) if (!items.includes(id)) problems.push(`${t.id}/${id}: no such exercise`)
  }
  for (const c of all) if (!used.has(c.id)) problems.push(`${c.id}: no exercise trains it`)
  return problems
}

/** Where the content is thin. This says something about the app and nothing about a student. */
export const contentGaps = () => concepts.map((c) => {
  const { main } = exercisesOf(c.id)
  return { concept: c, exercises: main.length, code: main.some((e) => e.kind === 'problem') }
}).filter((g) => g.exercises < 3 || !g.code)
