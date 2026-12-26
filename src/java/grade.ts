import { problemFacts } from '../lib/content.ts'
import { codeScore, contentOf } from '../lib/exam.ts'
import { errorOf } from '../lib/errors.ts'
import { record } from '../lib/record.ts'
import { getState, saveExam } from '../lib/store.ts'
import { runTests, type Broken, type OnStage } from './check.ts'

/**
 * Grades the code of a finished exam. An item keeps no grade while Java has not tested it, and then it counts nowhere.
 * Returns the last failure of Java, if there was one.
 */
export async function gradeCode(id: string, onStage: OnStage): Promise<Broken | undefined> {
  const exam = () => getState().exams.find((e) => e.id === id)
  let failure: Broken | undefined
  for (const n of exam()?.items.keys() ?? []) {
    const entry = exam()?.items[n]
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
    const now = exam()
    if (!now || now.items[n].score !== undefined) continue
    const right = outcome.kind === 'tests' ? outcome.tests.filter((t) => t.pass).length : 0
    const graded = outcome.kind === 'compile' ? { ...entry, score: 0, detail: 'Did not compile' } : codeScore(entry, right, content.item.tests.length)
    record({ kind: 'problem', topic: entry.topic, item: entry.item, correct: graded.score === entry.points, error: errorOf(outcome), exam: id })
    saveExam({ ...now, items: now.items.map((i, k) => (k === n ? graded : i)) })
  }
  return failure
}
