import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const css = readFileSync(new URL('./tokens.css', import.meta.url), 'utf8')
const pairs = Object.fromEntries([...css.matchAll(/--([\w-]+): light-dark\((#\w{6}), (#\w{6})\)/g)].map((m) => [m[1], { light: m[2], dark: m[3] }]))
const plain = Object.fromEntries([...css.matchAll(/--([\w-]+): (#\w{6});/g)].map((m) => [m[1], m[2]]))

const channel = (hex: string, at: number) => { const v = parseInt(hex.slice(at, at + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }
const luminance = (hex: string) => 0.2126 * channel(hex, 1) + 0.7152 * channel(hex, 3) + 0.0722 * channel(hex, 5)
const contrast = (a: string, b: string) => { const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }

const TEXT: [string, string[]][] = [
  ['ink', ['ground', 'surface', 'raised', 'deep', 'bar', 'now-band', 'done-band', 'wrong-band']],
  ['soft', ['ground', 'surface', 'raised', 'deep', 'bar', 'now-band']],
  ['act', ['ground', 'surface', 'raised', 'deep', 'bar', 'now-band']],
  ['act-ink', ['act-fill', 'act-hover']],
  ['now', ['ground', 'surface', 'now-band', 'bar']],
  ['done', ['ground', 'surface', 'done-band']],
  ['wrong', ['ground', 'surface', 'wrong-band']],
  ['stop', ['ground', 'surface', 'now-band']],
  ...['code-ink', 'keyword', 'type', 'string', 'number', 'comment', 'definition'].map((k): [string, string[]] => [k, ['deep', 'now-band', 'code-line']]),
]
/** Borders of controls, line numbers and coloured marks. */
const MARKS: [string, string[]][] = [['edge', ['ground', 'surface', 'deep']], ['code-dim', ['deep', 'now-band', 'surface']], ['done', ['raised']], ['stop', ['deep']], ['now', ['deep']], ['chart-right', ['ground']], ['chart-missed', ['ground']]]

describe.each(['light', 'dark'] as const)('%s theme', (theme) => {
  const low = (list: [string, string[]][], least: number) => list.flatMap(([text, grounds]) => grounds.map((g) => ({ pair: `${text} on ${g}`, ratio: contrast(pairs[text][theme], pairs[g][theme]) }))).filter((x) => x.ratio < least)
  it('has readable text (WCAG AA, 4.5)', () => expect(low(TEXT, 4.5)).toEqual([]))
  it('has visible borders and marks (3)', () => expect(low(MARKS, 3)).toEqual([]))
})

it('repeats the dark theme for browsers without light-dark()', () => {
  expect(Object.entries(pairs).filter(([name, { dark }]) => plain[name] !== dark)).toEqual([])
})
