import type { Files } from '../../content/types.ts'

export interface Diagnostic { error: boolean; file: string; line: number; column: number; code: string; message: string }
export interface RunResult { stdout: string; stderr: string; end: 'ok' | 'exit' | 'exception' | 'timeout' | 'lost'; file?: string; line?: number; cut?: boolean; depth?: number }

export const LIMIT_MS = 5000
const HARD_STOP_MS = 15_000
const OUTPUT_LIMIT = 60_000
/** Lower than real Java, because phones run out of stack much earlier. */
export const DEPTH_LIMIT = 1000
const FIELD = '\u0001'
const RECORD = '\u0002'

interface Reply { id?: number; type?: 'ready' | 'fatal' | 'output'; value?: string; error?: string; message?: string; stream?: number; text?: string }
interface Call { resolve: (value: string) => void; reject: (error: Error) => void }

/** Compiles and runs Java 8 in an iframe that holds CheerpJ, javac and the launcher. */
export class JavaRunner {
  ready!: Promise<void>
  private frameUrl: string
  private frame?: HTMLIFrameElement
  private opened!: { resolve: () => void; reject: (error: Error) => void }
  private calls = new Map<number, Call>()
  private nextId = 0
  private queue: Promise<unknown> = Promise.resolve()
  private onOutput?: (stream: number, text: string) => void

  constructor(frameUrl: string) {
    this.frameUrl = new URL(frameUrl, document.baseURI).href
    window.addEventListener('message', this.receive)
    this.open()
  }

  private open() {
    this.frame?.remove()
    this.ready = new Promise((resolve, reject) => { this.opened = { resolve, reject } })
    this.ready.catch(() => {})
    this.frame = Object.assign(document.createElement('iframe'), { src: this.frameUrl, hidden: true, title: 'Java' })
    document.body.append(this.frame)
  }

  close() {
    window.removeEventListener('message', this.receive)
    this.frame?.remove()
  }

  private receive = ({ source, data }: MessageEvent<Reply>) => {
    if (source !== this.frame?.contentWindow) return
    if (data.type === 'ready') this.opened.resolve()
    else if (data.type === 'fatal') this.opened.reject(new Error(data.message))
    else if (data.type === 'output') this.onOutput?.(data.stream!, data.text!)
    else {
      const call = this.calls.get(data.id!)
      this.calls.delete(data.id!)
      if (data.error) call?.reject(new Error(data.error))
      else call?.resolve(data.value!)
    }
  }

  private call(method: string, ...args: (string | number)[]) {
    const id = ++this.nextId
    return new Promise<string>((resolve, reject) => {
      this.calls.set(id, { resolve, reject })
      this.frame!.contentWindow!.postMessage({ id, method, args }, location.origin)
    })
  }

  /** Compiling replaces the classes that `run` uses, so everything that belongs together goes in one session. */
  session<T>(work: (java: JavaRunner) => Promise<T>): Promise<T> {
    const next = this.queue.then(() => work(this))
    this.queue = next.catch(() => {})
    return next
  }

  async compile(files: Files): Promise<Diagnostic[]> {
    await this.ready
    const packed = await this.call('compile', Object.entries(files).map(([name, text]) => name + FIELD + text).join(RECORD))
    return packed.split(RECORD).filter(Boolean).map((record) => {
      const [kind, file, line, column, code, message] = record.split(FIELD)
      return { error: kind === 'ERROR', file, line: +line, column: +column, code, message }
    })
  }

  /** Runs a class from the last successful compile. Every run starts with fresh static fields. */
  async run(mainClass = 'Main', stdin = '', depthLimit = DEPTH_LIMIT): Promise<RunResult> {
    await this.ready
    const result: RunResult = { stdout: '', stderr: '', end: 'ok' }
    this.onOutput = (stream, text) => {
      const key = stream === 1 ? 'stdout' : 'stderr'
      if (result[key].length < OUTPUT_LIMIT) result[key] += text
      else result.cut = true
    }
    let timer = 0
    const lost = new Promise<string>((resolve) => { timer = window.setTimeout(() => { this.open(); resolve('lost') }, HARD_STOP_MS) })
    try {
      const [end, file, line, depth] = (await Promise.race([this.call('run', mainClass, stdin, LIMIT_MS, depthLimit), lost])).split(FIELD)
      Object.assign(result, { end, file: file || undefined, line: +line || undefined, depth: +depth || undefined })
    } finally {
      clearTimeout(timer)
      this.onOutput = undefined
    }
    return result
  }
}
