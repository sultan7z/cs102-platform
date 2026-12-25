import { describe, expect, it } from 'vitest'
import { gradeParts } from '../../content/course.ts'
import { gradeSummary, readPoints } from './grades.ts'

describe('grade calculator', () => {
  it('uses weights that add up to 100', () => {
    expect(gradeParts.reduce((sum, p) => sum + p.weight, 0)).toBe(100)
  })
  it('says which average the open parts need', () => {
    const { earned, settled, open, needed } = gradeSummary({ labs: 5, 'quiz-1': 4, 'major-1': 11 }, 90)
    expect([earned, settled, open]).toEqual([20, 25, 75])
    expect(needed).toBeCloseTo(93.33, 2)
  })
  it('counts zero points as a grade', () => {
    expect(gradeSummary({ 'quiz-1': 0 }, 90)).toMatchObject({ earned: 0, settled: 5, best: 95 })
  })
  it('knows when the goal is safe or out of reach', () => {
    expect(gradeSummary({ final: 40, 'major-1': 15, 'major-2': 15 }, 60).needed).toBe(0)
    expect(gradeSummary({ final: 10 }, 90).needed).toBeGreaterThan(100)
    expect(gradeSummary(Object.fromEntries(gradeParts.map((p) => [p.id, 0])), 90).needed).toBeUndefined()
  })
  it('reads Arabic digits and both decimal marks', () => {
    expect(['١٢٫٥', '12,5', ' 7 ', ''].map(readPoints)).toEqual([12.5, 12.5, 7, undefined])
    expect(['abc', '-3', '1.2.3', '.'].map(readPoints)).toEqual([NaN, NaN, NaN, NaN])
  })
})
