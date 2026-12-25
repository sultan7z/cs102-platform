import { gradeParts } from '../../content/course.ts'

/** Reads "12.5", "12,5" and Arabic digits. Returns undefined for an empty field and NaN for anything else. */
export function readPoints(text: string) {
  const plain = text.trim().replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/[,٫]/, '.')
  return plain === '' ? undefined : /^\d+(\.\d*)?$|^\.\d+$/.test(plain) ? Number(plain) : NaN
}

/** Two decimals at most, without zeros at the end. */
export const tidy = (n: number) => String(Math.round(n * 100) / 100)

/** `needed` is the average in percent that the open parts must reach for the goal. */
export function gradeSummary(points: Record<string, number>, goal: number) {
  const known = gradeParts.filter((p) => points[p.id] !== undefined)
  const earned = known.reduce((sum, p) => sum + points[p.id], 0)
  const settled = known.reduce((sum, p) => sum + p.weight, 0)
  const open = 100 - settled
  return { earned, settled, open, best: earned + open, needed: open > 0 ? Math.max(0, ((goal - earned) / open) * 100) : undefined }
}
