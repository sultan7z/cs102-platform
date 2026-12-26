import type { Anchor, Ask, Checkpoint, ExecutionEvent, Note, VisualExample } from '../../content/visualizer/types.ts'
import type { Files } from '../../content/types.ts'
import type { Timeline } from './engine.ts'
import { valueText } from './describe.ts'

/** The event that an anchor means, or -1. */
export function locate(events: readonly ExecutionEvent[], files: Files, { kind, line, nth = 1 }: Anchor): number {
  const lines = new Map(Object.entries(files).map(([name, code]) => [name, code.split('\n')]))
  let left = nth
  return events.findIndex((e) => e.kind === kind && (!line || lines.get(e.at.file)![e.at.line - 1].includes(line)) && --left === 0)
}

/** What really happens at this event. The answer to every question comes from here. */
export function answer(ask: Ask, events: readonly ExecutionEvent[], timeline: Timeline, step: number): string | undefined {
  const event = events[step]
  const after = timeline.at(step)
  if ('variable' in ask) {
    const found = after.frames.at(-1)?.variables.find((v) => v.name === ask.variable)
    return found && valueText(found.value)
  }
  if ('objects' in ask) return String(after.heap.filter((o) => o.type === ask.objects).length)
  if ('changed' in ask) return 'id' in event && typeof event.id === 'string' ? event.id : undefined
  if ('method' in ask) return event.kind === 'method-call' || event.kind === 'constructor-enter' ? event.runs : undefined
  if ('output' in ask) return event.kind === 'output' ? event.text.trimEnd() : undefined
  const ended = timeline.at(step - 1).frames.at(-1)
  if (event.kind !== 'frame-pop' || !ended) return undefined
  if (ask.frame === true) return ended.method
  const variable = ended.variables.find((v) => v.name === ask.frame)
  return variable && `${variable.name} = ${valueText(variable.value)}`
}

export interface Question { step: number; checkpoint: Checkpoint; answer: string }

export function questionsOf(example: VisualExample, events: readonly ExecutionEvent[], timeline: Timeline): Map<number, Question> {
  return new Map(example.checkpoints.map((checkpoint) => {
    const step = locate(events, example.files, checkpoint.on)
    return [step, { step, checkpoint, answer: answer(checkpoint.ask, events, timeline, step) ?? '' }]
  }))
}

export const notesOf = (example: VisualExample, events: readonly ExecutionEvent[]): Map<number, Note> =>
  new Map(example.notes.map((note) => [locate(events, example.files, note.on), note]))
