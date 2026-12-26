import { beforeEach, describe, expect, it } from 'vitest'
import { createClock, IDLE_MS } from './clock.ts'

let time = 0
let clock: ReturnType<typeof createClock>
const pass = (seconds: number) => { time += seconds * 1000 }
beforeEach(() => { time = 5000; clock = createClock(() => time) })

describe('study time', () => {
  it('counts work', () => {
    for (let i = 0; i < 10; i++) { pass(30); clock.active() }
    expect(clock.seconds()).toBe(300)
  })
  it('does not count a hidden page', () => {
    pass(20)
    clock.show(false)
    pass(3600)
    clock.show(true)
    pass(10)
    expect(clock.seconds()).toBe(30)
  })
  it('counts only a part of a long break', () => {
    pass(3 * 3600)
    clock.active()
    pass(5)
    expect(clock.seconds()).toBe(IDLE_MS / 1000 + 5)
  })
  it('does not count waiting for Java, also when two waits overlap', () => {
    pass(10)
    clock.wait()
    pass(40)
    clock.wait()
    pass(40)
    clock.go()
    pass(40)
    clock.go()
    pass(10)
    expect(clock.seconds()).toBe(20)
  })
  it('never runs backwards when the clock of the device does', () => {
    pass(10)
    clock.active()
    pass(-100)
    expect(clock.seconds()).toBe(10)
  })
})
