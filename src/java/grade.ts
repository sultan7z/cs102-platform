import { problemFacts } from '../lib/content.ts'
import { codeScore, contentOf } from '../lib/exam.ts'
import { errorOf } from '../lib/errors.ts'
import { getState, updateExam } from '../lib/store.ts'
import { answerOf, notedItems } from '../lib/submit.ts'
import { runTests, type Broken, type OnStage } from './check.ts'

/**
 * Grades the code of a finished exam. An item keeps no grade while Java has not tested it, and then it counts nowhere.
 * The answer belongs to the end of the exam, with the help that was noted there. Returns the last failure of Java, if there was one.
 */
export async function gradeCode(id: string, onStage: OnStage): Promise<Broken | undefined> {
  const exam = () => getState().exams.find((e) => e.id === id)
  let failure: Broken | undefined
  for (const n of exam()?.items.keys() ?? []) {
    const now = exam()
    const entry = now && notedItems(now)[n]
    if (!entry || entry.score !== undefined || !entry.files) continue
    const content = contentOf(entry)
    if (content.kind !== 'problem') continue
    const outcome = await runTests(entry.files, content.item, problemFacts(entry.topic, entry.item).tests, onStage)
    if (outcome.kind === 'broken') {
      failure = outcome
      // After a crash the next item may still work. Without Java none does.
      if (outcome.reason === 'lost' || outcome.reason === 'internal') continue
      break
    }
    const right = outcome.kind === 'tests' ? outcome.tests.filter((t) => t.pass).length : 0
    const graded = outcome.kind === 'compile' ? { ...entry, score: 0, detail: 'Did not compile' } : codeScore(entry, right, content.item.tests.length)
    updateExam(id, (saved) => (saved.items[n].score === undefined ? { ...saved, items: saved.items.map((i, k) => (k === n ? graded : i)) } : undefined), [answerOf(graded, errorOf(outcome))])
  }
  return failure
}
