import type { Attempt, Draft } from './store.ts'

/**
 * Old answers do not say how much help there was, but a draft without hints and without a look at the solution proves that there was none.
 * The rest stays unknown. Returns all answers, and the same object where nothing was added.
 */
export function stampOld(attempts: Attempt[], drafts: Draft[]): Attempt[] {
  const byItem = new Map<string, Draft[]>()
  for (const d of drafts) {
    const [, topic, item] = /^(?:review\/)?([\w-]+)\/(?:problem\/)?([\w-]+)/.exec(d.id) ?? []
    const key = `${topic}/${item}`
    byItem.set(key, [...byItem.get(key) ?? [], d])
  }
  return attempts.map((a) => {
    const own = byItem.get(`${a.topic}/${a.item}`)
    if (a.kind !== 'problem' || a.id !== undefined || a.exam !== undefined || a.hints !== undefined || !own) return a
    const looks = own.flatMap((d) => (d.seen !== undefined && d.seen <= a.at ? [d.seen] : []))
    const patch: Partial<Attempt> = {
      ...(own.every((d) => d.hints === 0) && { hints: 0 }),
      ...(looks.length && a.shown === undefined && { shown: Math.max(...looks) }),
    }
    return Object.keys(patch).length ? { ...a, ...patch } : a
  })
}
