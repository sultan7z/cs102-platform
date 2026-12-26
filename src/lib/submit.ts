import { helpReader } from './evidence.ts'
import { endsAt, gradeItem } from './exam.ts'
import { detailedSince, draftsOf, knownHelp } from './record.ts'
import { getState, updateExam, type Exam, type ExamItem, type NewAttempt } from './store.ts'

type Help = NonNullable<ExamItem['help']>

/**
 * What the saved code says about help for a problem until the end of an exam. Later looks are not in it.
 * Where the time before the end can't be told from the time after it, the hints are left out, which means that nobody knows.
 * `closed` is an exam that an older version closed, so nothing was noted at its end.
 */
function helpUntil(end: number, { topic, item }: ExamItem, closed: boolean): Help {
  const { drafts, attempts } = getState()
  const own = draftsOf(drafts, topic, item)
  const from = detailedSince(attempts)
  const since = from !== undefined && from <= end ? from : undefined
  let gap = closed && !own.length
  const before = own.map((d) => {
    const seen = d.seen !== undefined && d.seen <= end ? d.seen : undefined
    const looked = d.looked !== undefined && d.looked <= end ? d.looked : undefined
    const late = d.hinted !== undefined && d.hinted > end
    // Only the first and the newest look have a time, and only the newest hint. Looks before Phase 2 have only the first.
    if ((seen !== undefined && looked === undefined && (d.looked !== undefined || since === undefined)) || (late && d.hints > 1)) gap = true
    return { ...d, seen, looked, hints: late ? 0 : d.hints }
  })
  const known = knownHelp(before, undefined, since)
  const { help } = helpReader()({ kind: 'problem', topic, item, correct: true, at: end, id: '', ...known })
  return gap && help === 'none' ? { shown: known.shown } : known
}

/** The items of an exam, and each problem without a grade has its note about help. A note that is there never changes. */
export const notedItems = (exam: Exam, end = exam.finishedAt ?? endsAt(exam)) => exam.items.map((i) => (i.kind === 'problem' && i.score === undefined && !i.help ? { ...i, help: helpUntil(end, i, exam.finishedAt !== undefined) } : i))

/** The answer that belongs to a graded item. */
export const answerOf = (i: ExamItem, error?: string): NewAttempt => ({ kind: i.kind, topic: i.topic, item: i.item, correct: i.score === i.points, given: i.answer, error, ...i.help })

/** Closes the exam and notes the help for its problems. Code is graded on the report page, because it needs Java. */
export function submitExam(exam: Exam) {
  const finishedAt = Math.min(Date.now(), endsAt(exam))
  const noted = getState().exams.find((e) => e.id === exam.id)?.items
  const graded = notedItems({ ...exam, items: exam.items.map((i, n) => (noted?.[n].help ? { ...i, help: noted[n].help } : i)) }, finishedAt).map((i) => (i.kind === 'problem' && !i.files ? { ...i, score: 0, detail: 'No code written' } : gradeItem(i)))
  updateExam(exam.id, (saved) => (saved.finishedAt ? undefined : { ...exam, items: graded, finishedAt }), graded.filter((i) => i.score !== undefined).map((i) => answerOf(i)))
}

/** Must run before a hint or a solution opens: exams that are over, but have no note yet, get what was known until then. */
export function keepExamHelp() {
  for (const exam of getState().exams) {
    if ((exam.finishedAt ?? endsAt(exam)) > Date.now() || !exam.items.some((i) => i.kind === 'problem' && i.files && i.score === undefined && !i.help)) continue
    const noted = notedItems(exam)
    updateExam(exam.id, (saved) => ({ ...saved, items: saved.items.map((i, n) => (i.score === undefined && !i.help && noted[n].help ? { ...i, help: noted[n].help } : i)) }))
  }
}
