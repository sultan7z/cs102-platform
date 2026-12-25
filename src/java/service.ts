import { useSyncExternalStore } from 'react'
import { JavaRunner, type RunResult } from './runner.ts'

export type Stage = 'idle' | 'runtime' | 'compiler' | 'ready' | 'offline' | 'failed'
export interface JavaState { stage: Stage; since: number; error?: string }

const WARM_UP = { 'Main.java': 'public class Main { public static void main(String[] a) { System.out.println(new int[] {1}[0]); } }' }

let state: JavaState = { stage: 'idle', since: 0 }
let runner: JavaRunner | undefined
const listeners = new Set<() => void>()

function set(stage: Stage, error?: string) {
  const keepClock = stage === 'compiler' || stage === 'ready'
  state = { stage, since: keepClock ? state.since : Date.now(), error }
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
  const step = (stage: Stage, error?: string) => { if (runner === mine) set(stage, error) }
  mine.session(async () => {
    await mine.ready
    step('compiler')
    await mine.compile(WARM_UP)
    await mine.run()
  }).then(() => step('ready'), (e: Error) => step(navigator.onLine ? 'failed' : 'offline', e.message))
}

/** Waits for Java if it is still starting, then gives `work` the compiler until it finishes. */
export async function withJava<T>(work: (java: JavaRunner) => Promise<T>) {
  preload()
  if (!runner) throw new Error('offline')
  return runner.session(work)
}

export async function run(java: JavaRunner, main: string, stdin?: string): Promise<RunResult> {
  const result = await java.run(main, stdin)
  if (result.end === 'lost') preload(true)
  return result
}
