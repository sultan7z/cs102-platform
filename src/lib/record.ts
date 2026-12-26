import { clock } from './clock.ts'
import { addAttempt, getState, type Attempt, type Draft } from './store.ts'

const DAY_SECONDS = 86_400
let from = 0
/** An exercise was opened. Time from here on belongs to it. */
export const startExercise = () => { from = clock.seconds() }

/** Every draft of one problem: the normal one, and those of repeats. */
export const draftsOf = (drafts: Record<string, Draft>, topic: string, item: string) => [drafts[`${topic}/${item}`], ...Object.values(drafts).filter((d) => d.id.startsWith(`review/${topic}/problem/${item}/`))].filter((d) => d !== undefined)

/**
 * What the drafts of a problem say about help before an answer. `open` is the draft that is on the screen, and an exam has none.
 * Hints that were opened before Phase 2.1 have no time. They are older than `since`, and without it nobody knows.
 */
export function knownHelp(all: Draft[], open: Draft | undefined, since?: number): Pick<Attempt, 'hints' | 'hinted' | 'shown'> {
  const others = all.filter((d) => d.id !== open?.id)
  const looks = [...others, ...open ? [open] : []].flatMap((d) => [d.seen, d.looked]).filter((x) => x !== undefined)
  const shown = looks.length ? { shown: Math.max(...looks) } : {}
  if (open?.hints) return { hints: open.hints, ...shown }
  const hinted = others.filter((d) => d.hints > 0).map((d) => ({ hints: d.hints, hinted: d.hinted ?? since })).sort((a, b) => (b.hinted ?? Infinity) - (a.hinted ?? Infinity))[0]
  if (!hinted) return { hints: 0, ...shown }
  return hinted.hinted === undefined ? shown : { hints: hinted.hints, hinted: hinted.hinted, ...shown }
}

/** When the first answer with details was saved. The answers of an exam may be older than that. */
export const detailedSince = (attempts: Attempt[]) => attempts.reduce<number | undefined>((first, a) => (a.id === undefined ? first : Math.min(first ?? Infinity, a.graded ?? a.at)), undefined)

type Answer = Pick<Attempt, 'kind' | 'topic' | 'item' | 'correct' | 'given' | 'error' | 'review' | 'session'>

/** Saves an answer that was given now with what is known about it. Exams are in submit.ts. `draft` is the code of a problem that was just tested. */
export function record(answer: Answer, draft?: Draft) {
  const now = clock.seconds()
  const seconds = Math.min(Math.round(now - from), DAY_SECONDS)
  from = now
  let help: Partial<Attempt> = {}
  if (answer.kind === 'problem') {
    const { drafts, attempts } = getState()
    help = knownHelp(draftsOf(drafts, answer.topic, answer.item), draft, detailedSince(attempts))
    // Drafts from before Phase 2 do not say whether they passed. Then a solved problem counts as passed.
    const old = draft && draft.passed === undefined && !draft.id.startsWith('review/') && attempts.some((a) => a.kind === 'problem' && a.topic === answer.topic && a.item === answer.item && a.correct && a.id === undefined && a.exam === undefined)
    if (draft?.passed || old) help.again = true
  }
  addAttempt({ ...answer, ...help, seconds })
}
