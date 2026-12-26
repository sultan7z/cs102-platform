import type { Files } from '../../content/types.ts'

export interface Diagnostic { error: boolean; file: string; line: number; column: number; code: string; message: string }
export interface RunResult { stdout: string; stderr: string; end: 'ok' | 'exit' | 'exception' | 'timeout'; file?: string; line?: number; cut?: boolean; depth?: number }

/**
 * Why Java itself failed. None of these says anything about the student's code.
 *   offline   there is no connection
 *   network   Java or a part of it could not be downloaded
 *   start     Java was downloaded but did not start
 *   lost      Java gave no answer, or was closed while it worked
 *   internal  Java answered with an error of its own
 */
export type FailureReason = 'offline' | 'network' | 'start' | 'lost' | 'internal'
export class JavaFailure extends Error {
  readonly reason: FailureReason
  constructor(reason: FailureReason, message: string) {
    super(message)
    this.reason = navigator.onLine === false ? 'offline' : reason
  }
}
/** What Chromium, Firefox and Safari say when a download fails. Without its loader script, `cheerpjInit` does not exist. */
const DOWNLOAD = /fetch|network|load failed|cheerpjInit/i
const failure = (reason: FailureReason, message: string) => new JavaFailure(DOWNLOAD.test(message) ? 'network' : reason, message)

/** Errors that a program which compiled can't cause by itself. Java reports them when a part of the runtime is missing or broken. */
const INTERNAL = /^Exception in thread "main" java\.lang\.(?:InternalError|UnknownError|UnsatisfiedLinkError|VerifyError|ClassFormatError|IncompatibleClassChangeError|NoSuchMethodError|NoSuchFieldError|AbstractMethodError|BootstrapMethodError|NoClassDefFoundError(?!: Could not initialize class)).*/m

export const LIMIT_MS = 5000
/** The program is stopped after LIMIT_MS from inside. When even that brings no answer, Java is gone. */
export const HARD_STOP_MS = 15_000
/** The first compile also downloads the compiler. */
export const START_LIMIT_MS = 180_000
export const COMPILE_LIMIT_MS = 60_000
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
  private compiled = false
  private closed?: JavaFailure
  private onOutput?: (stream: number, text: string) => void

  constructor(frameUrl: string) {
    this.frameUrl = new URL(frameUrl, document.baseURI).href
    window.addEventListener('message', this.receive)
    this.open()
  }

  private open() {
    this.frame?.remove()
    this.compiled = false
    this.ready = new Promise((resolve, reject) => { this.opened = { resolve, reject } })
    const timer = setTimeout(() => this.opened.reject(new JavaFailure('network', 'Java took too long to load')), START_LIMIT_MS)
    this.ready.catch(() => {}).finally(() => clearTimeout(timer))
    this.frame = Object.assign(document.createElement('iframe'), { src: this.frameUrl, hidden: true, title: 'Java' })
    document.body.append(this.frame)
  }

  /** Everything that still waits for an answer fails now, so no page waits forever. */
  close(why = new JavaFailure('lost', 'Java was started again')) {
    this.closed = why
    window.removeEventListener('message', this.receive)
    this.frame?.remove()
    this.opened.reject(why)
    this.dropCalls(why)
  }

  private dropCalls(why: JavaFailure) {
    for (const call of this.calls.values()) call.reject(why)
    this.calls.clear()
  }

  private receive = ({ source, data }: MessageEvent<Reply>) => {
    if (source !== this.frame?.contentWindow) return
    if (data.type === 'ready') this.opened.resolve()
    else if (data.type === 'fatal') this.opened.reject(failure('start', data.message ?? ''))
    else if (data.type === 'output') this.onOutput?.(data.stream!, data.text!)
    else {
      const call = this.calls.get(data.id!)
      this.calls.delete(data.id!)
      if (data.error) call?.reject(failure('internal', data.error))
      else call?.resolve(data.value!)
    }
  }

  /** Waits at most `limit` ms. After that this Java is of no use any more, so a new one is opened. */
  private async call(limit: number, method: string, ...args: (string | number)[]) {
    await this.ready
    if (this.closed) throw this.closed
    const id = ++this.nextId
    let timer: ReturnType<typeof setTimeout> | undefined
    try {
      return await new Promise<string>((resolve, reject) => {
        this.calls.set(id, { resolve, reject })
        timer = setTimeout(() => {
          this.dropCalls(new JavaFailure(this.compiled ? 'lost' : 'network', `No answer after ${limit / 1000} s`))
          this.open()
        }, limit)
        this.frame!.contentWindow!.postMessage({ id, method, args }, location.origin)
      })
    } finally { clearTimeout(timer) }
  }

  /** Compiling replaces the classes that `run` uses, so everything that belongs together goes in one session. */
  session<T>(work: (java: JavaRunner) => Promise<T>): Promise<T> {
    const next = this.queue.then(() => work(this))
    this.queue = next.catch(() => {})
    return next
  }

  async compile(files: Files): Promise<Diagnostic[]> {
    const packed = await this.call(this.compiled ? COMPILE_LIMIT_MS : START_LIMIT_MS, 'compile', Object.entries(files).map(([name, text]) => name + FIELD + text).join(RECORD))
    this.compiled = true
    return packed.split(RECORD).filter(Boolean).map((record) => {
      const [kind, file, line, column, code, message] = record.split(FIELD)
      return { error: kind === 'ERROR', file, line: +line, column: +column, code, message }
    })
  }

  /** Runs a class from the last successful compile. Every run starts with fresh static fields. */
  async run(mainClass = 'Main', stdin = '', depthLimit = DEPTH_LIMIT): Promise<RunResult> {
    const result: RunResult = { stdout: '', stderr: '', end: 'ok' }
    this.onOutput = (stream, text) => {
      const key = stream === 1 ? 'stdout' : 'stderr'
      if (result[key].length < OUTPUT_LIMIT) result[key] += text
      else result.cut = true
    }
    try {
      const [end, file, line, depth] = (await this.call(HARD_STOP_MS, 'run', mainClass, stdin, LIMIT_MS, depthLimit)).split(FIELD)
      Object.assign(result, { end, file: file || undefined, line: +line || undefined, depth: +depth || undefined })
    } finally {
      this.onOutput = undefined
    }
    const internal = result.end === 'exception' && INTERNAL.exec(result.stderr)
    if (internal) throw failure('internal', internal[0])
    return result
  }
}
