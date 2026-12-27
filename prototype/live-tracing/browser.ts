import { PortError } from './source.ts'
import type { JavaPort } from './types.ts'

const START_LIMIT_MS = 180_000
/** The first call also downloads the compiler. */
const WORK_LIMIT_MS = 120_000
/** Java stops a program itself long before. When even that brings no answer, this Java is gone. */
const RUN_LIMIT_MS = 15_000
const CONSOLE_LIMIT = 60_000

interface Reply { id?: number; type?: 'ready' | 'fatal' | 'output'; value?: string; error?: string; message?: string; stream?: number; text?: string }
export interface BrowserJava extends JavaPort { ready: Promise<void>; /** Ends everything at once and forgets it. The next call starts a new Java. */ cancel(): void; close(): void }

/**
 * A Java of its own in a frame of its own. It shares nothing with the Java that runs exercises, so nothing that happens here can change that one.
 * Messages are accepted only from this frame, and an answer only for the call that waits for it.
 */
export function openJava(frameUrl: string): BrowserJava {
  let frame: HTMLIFrameElement
  let ready: Promise<void>
  let opened: { resolve: () => void; reject: (e: Error) => void }
  let waiting: { id: number; stdout: string; stderr: string; resolve: (v: { value: string; stdout: string; stderr: string }) => void; reject: (e: Error) => void } | undefined
  let nextId = 0
  let open = false

  const receive = ({ source, origin, data }: MessageEvent<Reply>) => {
    if (!open || source !== frame.contentWindow || origin !== location.origin || !data || typeof data !== 'object') return
    if (data.type === 'ready') opened.resolve()
    else if (data.type === 'fatal') opened.reject(new PortError('runtime', data.message ?? 'Java did not start'))
    else if (data.type === 'output' && waiting) {
      const key = data.stream === 1 ? 'stdout' : 'stderr'
      waiting[key] = (waiting[key] + data.text).slice(0, CONSOLE_LIMIT)
    } else if (waiting && data.id === waiting.id) {
      const { stdout, stderr, resolve, reject } = waiting
      waiting = undefined
      if (typeof data.value === 'string') resolve({ value: data.value, stdout, stderr })
      else reject(new PortError('runtime', data.error ?? 'Java gave no answer'))
    }
  }
  const start = () => {
    ready = new Promise((resolve, reject) => { opened = { resolve, reject } })
    ready.catch(() => {})
    const { reject } = opened
    setTimeout(() => reject(new PortError('runtime', 'Java took too long to load')), START_LIMIT_MS)
    frame = Object.assign(document.createElement('iframe'), { src: frameUrl, hidden: true, title: 'Java for the prototype' })
    document.body.append(frame)
    open = true
  }
  const stop = (why: PortError) => {
    open = false
    frame.remove()
    opened.reject(why)
    waiting?.reject(why)
    waiting = undefined
  }

  addEventListener('message', receive)
  start()
  return {
    get ready() { return ready },
    async call(owner, method, ...args) {
      if (!open) start()
      await ready
      const id = ++nextId
      const timer = setTimeout(() => { if (waiting?.id === id) stop(new PortError('runtime', 'Java gave no answer')) }, method === 'run' && owner !== 'Probes' ? RUN_LIMIT_MS : WORK_LIMIT_MS)
      try {
        return await new Promise((resolve, reject) => {
          waiting = { id, stdout: '', stderr: '', resolve, reject }
          frame.contentWindow!.postMessage({ id, owner, method, args }, location.origin)
        })
      } finally { clearTimeout(timer) }
    },
    cancel: () => stop(new PortError('cancelled', 'The run was stopped')),
    close: () => { if (open) stop(new PortError('cancelled', 'The page was left')); removeEventListener('message', receive) },
  }
}
