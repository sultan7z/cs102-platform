import { exercises, type Exercise } from './concepts.ts'
import { topicContent } from './content.ts'

const KINDS = ['question', 'trace', 'bug', 'problem']

/**
 * The exercise that an address like "t/arrays-2d/question/q1" means, from the quiz, a lesson, a guide or anything else.
 * `found` is empty when there is none with this id. Undefined for every address that does not ask for one exercise.
 */
export function exerciseAt([section, topic, kind, item]: string[]): { found?: Exercise } | undefined {
  if (section !== 't' || !topicContent(topic) || !KINDS.includes(kind) || !item) return undefined
  const e = exercises.get(`${topic}/${item}`)
  return { found: e?.kind === kind ? e : undefined }
}
