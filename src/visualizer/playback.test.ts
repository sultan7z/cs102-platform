import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPlayback, SPEEDS, STEP_MS } from './playback.ts'

beforeEach(() => { vi.useFakeTimers() })
afterEach(() => { vi.useRealTimers() })

describe('playback', () => {
  it('starts paused at the first step', () => expect(createPlayback(5).get()).toEqual({ step: 0, playing: false, speed: 1 }))
  it('goes one step for each interval and stops at the end', () => {
    const p = createPlayback(4)
    p.play()
    vi.advanceTimersByTime(STEP_MS - 1)
    expect(p.get().step).toBe(0)
    vi.advanceTimersByTime(1)
    expect(p.get().step).toBe(1)
    vi.advanceTimersByTime(STEP_MS * 10)
    expect(p.get()).toMatchObject({ step: 3, playing: false })
    expect(vi.getTimerCount()).toBe(0)
  })
  it.each(SPEEDS)('keeps the time at %sx', (speed) => {
    const p = createPlayback(10)
    p.setSpeed(speed)
    p.play()
    vi.advanceTimersByTime((STEP_MS / speed) * 3 + 1)
    expect(p.get().step).toBe(3)
  })
  it('never has two timers, whatever is pressed', () => {
    const p = createPlayback(100)
    for (let i = 0; i < 20; i++) { p.play(); p.toggle(); p.toggle(); p.setSpeed(2); p.play() }
    expect(vi.getTimerCount()).toBe(1)
    const { step } = p.get()
    vi.advanceTimersByTime(STEP_MS / 2)
    expect(p.get().step).toBe(step + 1)
  })
  it.each([
    ['next', (p: ReturnType<typeof createPlayback>) => p.next(), 3],
    ['previous', (p: ReturnType<typeof createPlayback>) => p.previous(), 1],
    ['a jump', (p: ReturnType<typeof createPlayback>) => p.jump(7), 7],
    ['restart', (p: ReturnType<typeof createPlayback>) => p.restart(), 0],
    ['pause', (p: ReturnType<typeof createPlayback>) => p.pause(), 2],
  ])('stops when the student uses %s', (_, act, step) => {
    const p = createPlayback(10)
    p.play()
    vi.advanceTimersByTime(STEP_MS * 2)
    act(p)
    expect(p.get()).toMatchObject({ step, playing: false })
    vi.advanceTimersByTime(STEP_MS * 5)
    expect(p.get().step).toBe(step)
  })
  it('stays inside the program', () => {
    const p = createPlayback(3)
    p.previous()
    expect(p.get().step).toBe(0)
    p.jump(99)
    expect(p.get().step).toBe(2)
    p.next()
    expect(p.get().step).toBe(2)
  })
  it('starts again when play is pressed at the end', () => {
    const p = createPlayback(3)
    p.jump(2)
    p.play()
    expect(p.get()).toMatchObject({ step: 0, playing: true })
  })
  it('does nothing after it was disposed, not even a step that was already planned', () => {
    const p = createPlayback(5), listener = vi.fn()
    p.subscribe(listener)
    p.play()
    p.dispose()
    listener.mockClear()
    vi.advanceTimersByTime(STEP_MS * 5)
    p.play()
    p.next()
    vi.advanceTimersByTime(STEP_MS * 5)
    expect(p.get()).toMatchObject({ step: 0, playing: false })
    expect(listener).not.toHaveBeenCalled()
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('questions', () => {
  const asking = () => createPlayback(6, () => new Set([2]))
  it('stop the playback before the event and show it only after the answer', () => {
    const p = asking()
    p.play()
    vi.advanceTimersByTime(STEP_MS * 5)
    expect(p.get()).toMatchObject({ step: 1, playing: false, asking: 2 })
    p.play()
    p.next()
    expect(p.get().step).toBe(1)
    p.reveal()
    expect(p.get()).toMatchObject({ step: 2, playing: false })
    expect(p.get().asking).toBeUndefined()
  })
  it('are asked once, and again after a restart', () => {
    const p = asking()
    p.next(); p.next(); p.reveal(); p.previous(); p.next()
    expect(p.get().step).toBe(2)
    p.restart(); p.next(); p.next()
    expect(p.get().asking).toBe(2)
  })
  it('go away when the student moves by hand', () => {
    const p = asking()
    p.next(); p.next(); p.previous()
    expect(p.get()).toMatchObject({ step: 1 })
    expect(p.get().asking).toBeUndefined()
    p.jump(4)
    expect(p.get()).toMatchObject({ step: 4 })
  })
})
