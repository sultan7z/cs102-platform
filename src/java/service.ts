import { useSyncExternalStore } from 'react'
import { JavaFailure, JavaRunner } from './runner.ts'

export type Stage = 'idle' | 'runtime' | 'compiler' | 'ready' | 'offline' | 'failed'
export interface JavaState { stage: Stage; since: number }

const WARM_UP = { 'Main.java': 'public class Main { public static void main(String[] a) { System.out.println(new int[] {1}[0]); } }' }

let state: JavaState = { stage: 'idle', since: 0 }
let runner: JavaRunner | undefined
const listeners = new Set<() => void>()

function set(stage: Stage) {
  const keepClock = stage === 'compiler' || stage === 'ready'
  state = { stage, since: keepClock ? state.since : Date.now() }
  listeners.forEach((notify) => notify())
}

const subscribe = (notify: () => void) => {
  listeners.add(notify)
  return () => void listeners.delete(notify)
}
export const useJava = () => useSyncExternalStore(subscribe, () => state)

/** Starts Java in the background and compiles a small program, because the first compile is the slow one. */
export function preload(restart = false) {
  const working = state.stage === 'runtime' || state.stage === 'compiler' || state.stage === 'ready'
  if (working && !restart) return
  runner?.close()
  runner = undefined
  if (!navigator.onLine) return set('offline')
  const mine = new JavaRunner('java/frame.html')
  runner = mine
  set('runtime')
  const step = (stage: Stage) => { if (runner === mine) set(stage) }
  mine.session(async () => {
    await mine.ready
    step('compiler')
    await mine.compile(WARM_UP)
    await mine.run()
  }).then(() => step('ready'), (e: JavaFailure) => {
    step(navigator.onLine ? 'failed' : 'offline')
    mine.close(e)
  })
}

/** Waits for Java if it is still starting, then gives `work` the compiler until it finishes. Fails only with a JavaFailure. */
export async function withJava<T>(work: (java: JavaRunner) => Promise<T>): Promise<T> {
  preload()
  const mine = runner
  if (!mine) throw new JavaFailure('offline', '')
  try { return await mine.session(work) } catch (e) {
    // Someone started Java again while this waited, so it continues with the new one.
    if (runner && runner !== mine) return withJava(work)
    // The next run gets a new Java. One that never started is replaced by `preload`.
    if (state.stage === 'ready') preload(true)
    throw e instanceof JavaFailure ? e : new JavaFailure('internal', String(e))
  }
}
