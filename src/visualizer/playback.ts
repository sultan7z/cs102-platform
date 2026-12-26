export const SPEEDS = [0.25, 0.5, 1, 1.5, 2] as const
export type Speed = (typeof SPEEDS)[number]
/** One event at normal speed. Long enough to look at the memory and read the first sentence. */
export const STEP_MS = 1800

export interface PlaybackState {
  readonly step: number
  readonly playing: boolean
  readonly speed: Speed
  /** The event that waits for a prediction. It has not been shown yet. */
  readonly asking?: number
}

export interface Playback {
  get: () => PlaybackState
  subscribe: (listener: () => void) => () => void
  play: () => void
  pause: () => void
  toggle: () => void
  next: () => void
  previous: () => void
  restart: () => void
  jump: (step: number) => void
  setSpeed: (speed: Speed) => void
  /** Shows the event that waited for a prediction. Skipping does the same. */
  reveal: () => void
  /** Ends the playback for good. A timer that is still open does nothing after this. */
  dispose: () => void
}

/**
 * Moves through `length` events. It knows nothing about Java or the screen.
 * There is at most one timer. Every action removes it first, so two of them can never run and none can fire late.
 */
export function createPlayback(length: number, questions: () => ReadonlySet<number> = () => new Set()): Playback {
  let state: PlaybackState = { step: 0, playing: false, speed: 1 }
  let timer: ReturnType<typeof setTimeout> | undefined
  let over = false
  const asked = new Set<number>()
  const listeners = new Set<() => void>()
  const last = Math.max(0, length - 1)

  const set = (change: Partial<PlaybackState>) => {
    clearTimeout(timer)
    timer = undefined
    if (over) return
    const next = { ...state, ...change }
    if (next.step >= last || next.asking !== undefined) next.playing = false
    state = next
    if (state.playing) timer = setTimeout(forward, STEP_MS / state.speed)
    for (const listener of [...listeners]) listener()
  }
  const forward = () => {
    const step = Math.min(last, state.step + 1)
    if (step !== state.step && questions().has(step) && !asked.has(step)) set({ asking: step })
    else set({ step })
  }
  const manual = (step: number) => set({ step: Math.max(0, Math.min(last, Math.trunc(step))), playing: false, asking: undefined })

  const playback: Playback = {
    get: () => state,
    subscribe: (listener) => { listeners.add(listener); return () => { listeners.delete(listener) } },
    play: () => {
      if (state.playing || state.asking !== undefined) return
      if (state.step >= last) { asked.clear(); set({ step: 0, playing: true }) } else set({ playing: true })
    },
    pause: () => { if (state.playing) set({ playing: false }) },
    toggle: () => (state.playing ? playback.pause() : playback.play()),
    next: () => {
      if (state.asking !== undefined) return
      if (state.playing) set({ playing: false })
      forward()
    },
    previous: () => manual(state.asking === undefined ? state.step - 1 : state.step),
    restart: () => { asked.clear(); manual(0) },
    jump: manual,
    setSpeed: (speed) => set({ speed }),
    reveal: () => {
      if (state.asking === undefined) return
      asked.add(state.asking)
      set({ step: state.asking, asking: undefined })
    },
    dispose: () => { set({ playing: false }); over = true; listeners.clear() },
  }
  return playback
}
