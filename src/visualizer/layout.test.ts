import { describe, expect, it } from 'vitest'
import { wires, type Box } from './layout.ts'

const box = (left: number, top: number, width = 100, height = 80): Box => ({ left, top, right: left + width, bottom: top + height })
const end = (head: string) => head.match(/^M([\d.-]+) ([\d.-]+)/)!.slice(1).map(Number)

describe('arrows', () => {
  it('end at the left edge of an object further right', () => {
    const [w] = wires([{ key: 'a', to: 'A', x: 100, y: 20 }], new Map([['A', box(200, 0)]]))
    expect(end(w.head)).toEqual([199, 13])
    expect(w.path.startsWith('M100 20C')).toBe(true)
  })
  it('go around the right side to an object in the same column', () => {
    const [w] = wires([{ key: 'a', to: 'A', x: 300, y: 200 }], new Map([['A', box(200, 0)]]))
    expect(end(w.head)[0]).toBe(301)
  })
  it('end at different heights when two of them lead to one object, in the order of their starts', () => {
    const two = wires([{ key: 'b', to: 'A', x: 0, y: 90 }, { key: 'a', to: 'A', x: 0, y: 10 }], new Map([['A', box(200, 0)]]))
    const [b, a] = two.map((w) => end(w.head)[1])
    expect(a).toBeLessThan(b)
  })
  it('run below a card that stands between', () => {
    const objects = new Map([['A', box(200, 0)], ['B', box(400, 0)]])
    const [w] = wires([{ key: 'b', to: 'B', x: 100, y: 40 }], objects)
    const level = Number(w.path.match(/ ([\d.]+)H/)![1])
    expect(level).toBeGreaterThan(80)
    expect(wires([{ key: 'b', to: 'B', x: 300, y: 40 }], objects)[0].path).not.toContain('H')
  })
  it('are not drawn to an object that is not on the screen', () => expect(wires([{ key: 'a', to: 'X', x: 0, y: 0 }], new Map())).toEqual([]))
})
