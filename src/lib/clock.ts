/** A gap without any key, touch or scroll counts at most this long, because reading is quiet but a break is not study time. */
export const IDLE_MS = 120_000

/**
 * Adds up the time in which somebody really works. Hidden pages, long breaks and waiting for Java do not count.
 * The result is an estimate: nobody can know whether a quiet page is read.
 */
export function createClock(now: () => number) {
  let total = 0
  let last = now()
  let hidden = false
  let waits = 0
  const running = () => !hidden && waits === 0
  /** Closes the time since the last sign of life. */
  const settle = () => {
    const at = now()
    if (running()) total += Math.min(Math.max(0, at - last), IDLE_MS)
    last = at
  }
  return {
    active: () => settle(),
    show: (visible: boolean) => { settle(); hidden = !visible },
    /** Java loads, compiles or runs. Waits can overlap. */
    wait: () => { settle(); waits++ },
    go: () => { settle(); waits = Math.max(0, waits - 1) },
    seconds: () => { settle(); return total / 1000 },
  }
}

export const clock = createClock(() => performance.now())

export function startClock() {
  clock.show(!document.hidden)
  document.addEventListener('visibilitychange', () => clock.show(!document.hidden))
  for (const sign of ['pointerdown', 'pointermove', 'keydown', 'scroll', 'touchmove']) addEventListener(sign, clock.active, { passive: true, capture: true })
}
