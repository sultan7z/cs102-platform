const LIMIT_MS = 5000;
const HARD_STOP_MS = 15000;

export class JavaRunner {
  #calls = new Map();
  #nextId = 0;
  #output = null;

  constructor() {
    window.addEventListener('message', ({ source, data }) => {
      if (source !== this.frame?.contentWindow) return;
      if (data.type === 'ready') this.#opened.resolve();
      else if (data.type === 'fatal') this.#opened.reject(new Error(data.message));
      else if (data.type === 'output') this.#output?.(data);
      else this.#settle(data);
    });
    this.#open();
  }

  #opened;

  #open() {
    this.frame?.remove();
    this.ready = new Promise((resolve, reject) => { this.#opened = { resolve, reject }; });
    this.frame = Object.assign(document.createElement('iframe'), { src: new URL('../java/frame.html', import.meta.url).href, hidden: true });
    document.body.append(this.frame);
  }

  #settle({ id, value, error }) {
    const call = this.#calls.get(id);
    this.#calls.delete(id);
    if (error) call?.reject(new Error(error));
    else call?.resolve(value);
  }

  #call(method, ...args) {
    const id = ++this.#nextId;
    return new Promise((resolve, reject) => {
      this.#calls.set(id, { resolve, reject });
      this.frame.contentWindow.postMessage({ id, method, args }, location.origin);
    });
  }

  async run(files, { mainClass = 'Main', stdin = '' } = {}) {
    await this.ready;
    const t0 = performance.now();
    const packed = await this.#call('compile', files.map((f) => `${f.name}\u0001${f.content}`).join('\u0002'));
    const compileMs = performance.now() - t0;
    const diagnostics = packed.split('\u0002').filter(Boolean).map((record) => {
      const [kind, fileName, line, column, code, message] = record.split('\u0001');
      return { type: 'javac', severity: kind === 'ERROR' ? 'error' : 'warning', fileName, lineNumber: +line, columnNumber: +column, code, message };
    });
    if (diagnostics.some((d) => d.severity === 'error')) return { ok: false, stage: 'javac', diagnostics, compileMs, run: null };
    const run = { stdout: '', stderr: '', error: null, timedOut: false };
    this.#output = ({ stream, text }) => { run[stream === 1 ? 'stdout' : 'stderr'] += text; };
    const t1 = performance.now();
    let timer;
    const timeout = new Promise((resolve) => { timer = setTimeout(() => { run.timedOut = true; this.#open(); resolve(); }, HARD_STOP_MS); });
    try {
      const [outcome = 'timeout', file = null, line = null] = (await Promise.race([this.#call('run', mainClass, stdin, LIMIT_MS), timeout]))?.split('\u0001') ?? [];
      run.timedOut = outcome === 'timeout';
      run.lastLine = line && { file, line: +line };
    } catch (e) {
      run.error = e.message;
    }
    clearTimeout(timer);
    this.#output = null;
    run.runMs = performance.now() - t1;
    return { ok: true, stage: 'run', diagnostics, compileMs, run };
  }
}
