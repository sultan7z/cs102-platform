/** Where the arrows run. Only numbers go in and out, so this can be tested without a browser. */
export interface Box { left: number; right: number; top: number; bottom: number }
export interface Port { key: string; to: string; /** The dot where the arrow starts. */ x: number; y: number }
export interface Wire { key: string; to: string; path: string; head: string }

const HEAD = 7
/** Space between two arrows that end at the same object or run beside each other. */
const GAP = 9
const round = (n: number) => Math.round(n * 10) / 10
const tip = (x: number, y: number, side: 1 | -1) => `M${round(x)} ${round(y)}l${-side * HEAD} -4.500v9z`

const curve = (a: number, b: number, c: number, d: number, t: number) => (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t ** 2 * c + t ** 3 * d

/** The cards that a curve from (x, y) to (tx, ty) would touch. */
function between(objects: Iterable<Box>, x: number, y: number, tx: number, ty: number, pull: number): Box[] {
  const points = Array.from({ length: 24 }, (_, i) => [curve(x, x + pull, tx - pull, tx, i / 23), curve(y, y, ty, ty, i / 23)])
  return [...objects].filter((b) => b.left > x && b.right < tx && points.some(([px, py]) => px > b.left && px < b.right && py > b.top - 4 && py < b.bottom + 4))
}

/**
 * An arrow to an object further right ends at its left edge. An arrow to an object in the same column or further left
 * goes around on the right side, Each arrow ends at its own height.
 * When a card stands between, the arrow runs below it.
 */
export function wires(ports: readonly Port[], objects: ReadonlyMap<string, Box>): Wire[] {
  const arrivals = new Map<string, Port[]>()
  for (const p of ports) if (objects.has(p.to)) arrivals.set(p.to, [...arrivals.get(p.to) ?? [], p])
  for (const list of arrivals.values()) list.sort((a, b) => a.y - b.y || a.x - b.x)

  const around = ports.filter((p) => { const o = objects.get(p.to); return o && o.left <= p.x }).sort((a, b) => Math.abs(objects.get(a.to)!.top - a.y) - Math.abs(objects.get(b.to)!.top - b.y))
  const lane = new Map(around.map((p, i) => [p.key, i]))

  let below = 0
  return ports.flatMap((p) => {
    const box = objects.get(p.to)
    if (!box) return []
    const list = arrivals.get(p.to)!
    const room = Math.max(0, box.bottom - box.top - 22)
    const step = Math.min(GAP, list.length > 1 ? room / (list.length - 1) : 0)
    const y = box.top + 13 + list.indexOf(p) * step
    const bend = lane.get(p.key)
    if (bend === undefined) {
      const x = box.left - 1
      const pull = Math.max(18, (x - p.x) * 0.5)
      const cards = between(objects.values(), p.x, p.y, x, y, pull)
      if (cards.length) {
        const from = Math.min(...cards.map((c) => c.left)), to = Math.max(...cards.map((c) => c.right))
        const level = Math.max(...[...objects.values()].filter((c) => c.left >= from && c.right <= to).map((c) => c.bottom)) + 12 + below++ * GAP
        const middle = (a: number, b: number) => round((a + b) / 2)
        return [{ key: p.key, to: p.to, path: `M${round(p.x)} ${round(p.y)}C${middle(p.x, from)} ${round(p.y)} ${middle(p.x, from)} ${round(level)} ${round(from)} ${round(level)}H${round(to)}C${middle(to, x)} ${round(level)} ${middle(to, x)} ${round(y)} ${round(x - HEAD)} ${round(y)}`, head: tip(x, y, 1) }]
      }
      return [{ key: p.key, to: p.to, path: `M${round(p.x)} ${round(p.y)}C${round(p.x + pull)} ${round(p.y)} ${round(x - HEAD - pull)} ${round(y)} ${round(x - HEAD)} ${round(y)}`, head: tip(x, y, 1) }]
    }
    const x = box.right + 1
    const far = Math.max(p.x, x) + 14 + bend * GAP
    return [{ key: p.key, to: p.to, path: `M${round(p.x)} ${round(p.y)}C${round(far)} ${round(p.y)} ${round(far)} ${round(y)} ${round(x + HEAD)} ${round(y)}`, head: tip(x, y, -1) }]
  })
}
