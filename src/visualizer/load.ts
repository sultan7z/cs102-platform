import type { ExecutionTrace, VisualExample } from '../../content/visualizer/types.ts'
import { eventFact } from './describe.ts'
import { createTimeline, type Timeline } from './engine.ts'
import { columns } from './memory.ts'
import { notesOf, questionsOf, type Question } from './questions.ts'
import { validateTrace } from './validate.ts'
import type { Note } from '../../content/visualizer/types.ts'

/** Each example is a file of its own and is fetched when it is opened. The service worker keeps all of them for use without a connection. */
const examples = import.meta.glob<VisualExample>('../../content/visualizer/examples/*.ts', { import: 'example' })
const traces = import.meta.glob<ExecutionTrace>('../../content/visualizer/recorded/*.json', { import: 'default' })

export interface Loaded { example: VisualExample; trace: ExecutionTrace; timeline: Timeline; notes: Map<number, Note>; questions: Map<number, Question>; columns: Map<string, number>; /** The short fact beside the name of each event. */ facts: string[] }

/** Connects a program with its trace. A trace that cannot be true is refused, because a wrong picture teaches something wrong. */
export function prepare(example: VisualExample, trace: ExecutionTrace): Loaded {
  const problems = validateTrace(trace, example.files)
  if (problems.length) throw new Error(problems[0])
  const timeline = createTimeline(trace)
  // Only the state before knows which frame ends.
  const facts = trace.events.map((e, i) => (e.kind === 'frame-pop' ? timeline.at(i - 1).frames.at(-1)!.method : eventFact(e)))
  return { example, trace, timeline, notes: notesOf(example, trace.events), questions: questionsOf(example, trace.events, timeline), columns: columns(trace.events), facts }
}

export async function loadExample(id: string): Promise<Loaded> {
  const [example, trace] = await Promise.all([examples[`../../content/visualizer/examples/${id}.ts`](), traces[`../../content/visualizer/recorded/${id}.json`]()])
  return prepare(example, trace)
}
