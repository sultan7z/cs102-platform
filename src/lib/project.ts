import { project } from '../../content/project.ts'
import type { Plan } from './store.ts'

const filled = (plan: Plan, id: string) => !!plan.notes[id]?.trim()

export function planProgress(plan: Plan) {
  const notes = project.flatMap((p) => p.notes ?? [])
  const checks = project.flatMap((p) => p.checks ?? [])
  return { done: notes.filter((n) => filled(plan, n.id)).length + checks.filter((c) => plan.done.includes(c.id)).length, total: notes.length + checks.length }
}

export const planText = (plan: Plan) =>
  project.map((part) => [
    part.title.toUpperCase(),
    ...(part.notes ?? []).map((n) => `${n.label}\n${filled(plan, n.id) ? plan.notes[n.id].trim() : '(open)'}`),
    ...(part.checks ?? []).map((c) => `[${plan.done.includes(c.id) ? 'x' : ' '}] ${c.text}`),
  ].join('\n')).join('\n\n')
