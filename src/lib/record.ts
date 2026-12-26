import { clock } from './clock.ts'
import { addAttempt, getState, type Attempt, type Draft } from './store.ts'

const DAY_SECONDS = 86_400
let from = 0
/** An exercise was opened. Time from here on belongs to it. */
export const startExercise = () => { from = clock.seconds() }

/** Every draft of one problem: the normal one, and those of repeats. */
export const draftsOf = (drafts: Record<string, Draft>, topic: string, item: string) => [drafts[`${topic}/${item}`], ...Object.values(drafts).filter((d) => d.id.startsWith(`review/${topic}/problem/${item}/`))].filter((d) => d !== undefined)
const looksAt = (all: Draft[]) => all.flatMap((d) => [d.seen, d.looked]).filter((x) => x !== undefined)

type Answer = Pick<Attempt, 'kind' | 'topic' | 'item' | 'correct' | 'given' | 'exam' | 'error' | 'review' | 'session'>

/** Saves an answer with what is known about it. `draft` is the code of a problem that was just tested. */
export function record(answer: Answer, draft?: Draft) {
  const now = clock.seconds()
  const seconds = Math.min(Math.round(now - from), DAY_SECONDS)
  from = now
  const help: Partial<Attempt> = {}
  if (answer.kind === 'problem') {
    const { drafts, attempts } = getState()
    const all = draftsOf(drafts, answer.topic, answer.item)
    const looks = looksAt(draft ? [...all, draft] : all)
    help.hints = answer.exam === undefined ? draft?.hints ?? 0 : 0
    if (looks.length) help.shown = Math.max(...looks)
    // Drafts from before Phase 2 do not say whether they passed. Then a solved problem counts as passed.
    const old = draft && draft.passed === undefined && !draft.id.startsWith('review/') && attempts.some((a) => a.kind === 'problem' && a.topic === answer.topic && a.item === answer.item && a.correct && a.id === undefined && a.exam === undefined)
    if (answer.exam === undefined && (draft?.passed || old)) help.again = true
  }
  const known = Object.fromEntries(Object.entries({ ...answer, ...help }).filter(([, v]) => v !== undefined)) as Answer
  // An exam is graded all at once, so the time of a single answer is not known.
  addAttempt({ ...known, ...(answer.exam === undefined && { seconds }) })
}
