/** Development only: calls the launcher of the app and the tracer on a real JDK 8. */
import { execFileSync, spawn } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { jdk, jdkEnv } from '../../scripts/jdk.ts'

export interface Answer { value: string; stdout: string; stderr: string }

const here = import.meta.dirname
const root = path.join(here, '../..')

export function startJdk() {
  const classes = mkdtempSync(path.join(tmpdir(), 'on-jdk-'))
  const work = mkdtempSync(path.join(tmpdir(), 'on-jdk-work-'))
  execFileSync(`${jdk}/bin/javac`, ['-XDignore.symbol.file', '-d', classes, path.join(here, 'java/check/OnJdk.java')], { env: jdkEnv })
  const path_ = [classes, `${root}/public/java/launcher.jar`, `${here}/tracer.jar`, `${here}/probes.jar`, `${jdk}/lib/tools.jar`].join(':')
  const child = spawn(`${jdk}/bin/java`, ['-Dfile.encoding=UTF-8', '-Xverify:all', '-Djava.system.class.loader=OnJdk$Loader', '-cp', path_, 'OnJdk'], { cwd: work, env: jdkEnv, stdio: ['pipe', 'pipe', 'inherit'] })
  let data = Buffer.alloc(0)
  const waiting: ((a: Answer) => void)[] = []
  child.stdout.on('data', (c: Buffer) => {
    data = Buffer.concat([data, c])
    for (;;) {
      const parts: string[] = []
      let at = 0
      while (parts.length < 3 && at + 4 <= data.length && at + 4 + data.readInt32BE(at) <= data.length) {
        const n = data.readInt32BE(at)
        parts.push(data.toString('utf8', at + 4, at + 4 + n))
        at += 4 + n
      }
      if (parts.length < 3) return
      data = data.subarray(at)
      waiting.shift()!({ value: parts[0], stdout: parts[1], stderr: parts[2] })
    }
  })
  const int = (n: number) => { const b = Buffer.alloc(4); b.writeInt32BE(n); return b }
  const text = (s: string) => { const b = Buffer.from(s); return Buffer.concat([int(b.length), b]) }
  return {
    call: (owner: 'Launcher' | 'Tracer' | 'Probes', method: string, ...args: (string | number)[]) => new Promise<Answer>((resolve) => {
      waiting.push(resolve)
      child.stdin.write(Buffer.concat([text(owner), text(method), int(args.length), ...args.map((a) => (typeof a === 'number' ? Buffer.concat([Buffer.from([1]), int(a)]) : Buffer.concat([Buffer.from([0]), text(a)])))]))
    }),
    close: () => { child.stdin.end(); rmSync(classes, { recursive: true }); rmSync(work, { recursive: true }) },
  }
}
