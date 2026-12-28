import { execFileSync, spawn } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import type { Files } from '../content/types.ts'

export interface Job { id: string; files: Files; mode?: 'record' | 'guard'; runs?: { main: string; stdin?: string }[] }
export interface CompileError { file: string; line: number; code: string; message: string }
export interface Run { output: string; failure: string; events: { file: string; line: number; printed: number }[]; trace: string }
export interface Result { errors: CompileError[]; runs: Run[] }

export const jdk = process.env.JDK8_HOME || '/usr/lib/jvm/java-8-openjdk-amd64'
export const jdkEnv = { ...process.env }
const env = jdkEnv
delete env.JAVA_TOOL_OPTIONS
delete env._JAVA_OPTIONS

if (!existsSync(`${jdk}/lib/tools.jar`)) throw new Error(`No JDK 8 in ${jdk}. Install openjdk-8-jdk-headless or set JDK8_HOME.`)

const java = path.join(import.meta.dirname, '../java')

function buildHarness() {
  const out = mkdtempSync(path.join(tmpdir(), 'harness-'))
  const sources = ['harness', 'launcher/cs102run'].flatMap((d) => readdirSync(path.join(java, d)).map((f) => path.join(java, d, f)))
  execFileSync(`${jdk}/bin/javac`, ['-XDignore.symbol.file', '-cp', `${jdk}/lib/tools.jar`, '-d', out, ...sources], { env })
  return out
}

const jarOf = (file: string) => {
  const folder = mkdtempSync(path.join(tmpdir(), 'jar-'))
  execFileSync(`${jdk}/bin/jar`, ['xf', file], { cwd: folder, env })
  return new Map(readdirSync(folder, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => path.join(f.parentPath, f.name)).map((f) => [path.relative(folder, f), readFileSync(f)]))
}

/** Files of the launcher in public/java that differ from what its sources give now. */
export function staleLauncher() {
  const built = path.join(mkdtempSync(path.join(tmpdir(), 'launcher-')), 'launcher.jar')
  execFileSync('sh', [path.join(java, 'build.sh'), built], { env })
  const [now, saved] = [built, path.join(java, '../public/java/launcher.jar')].map(jarOf)
  return [...new Set([...now.keys(), ...saved.keys()])].filter((f) => !saved.get(f) || !now.get(f)?.equals(saved.get(f)!))
}

/** What javac8.jar makes of each program, its classes and messages. With the classes of javac that the launcher changes, or without them. */
export function compiledBy(launcher: boolean, jobs: Job[]) {
  const jars = [...(launcher ? ['launcher.jar'] : []), 'javac8.jar'].map((f) => path.join(java, '../public/java', f))
  const cwd = mkdtempSync(path.join(tmpdir(), 'programs-'))
  const output = execFileSync(`${jdk}/bin/java`, ['-Dfile.encoding=UTF-8', '-Xverify:all', '-cp', [buildHarness(), ...jars].join(':'), 'Compiled', cwd], { cwd, env, input: encode(jobs), maxBuffer: 1e9 })
  return output.toString().trim().split('\n')
}

function encode(jobs: Job[]) {
  const parts: Buffer[] = []
  const int = (n: number) => { const b = Buffer.alloc(4); b.writeInt32BE(n); parts.push(b) }
  const text = (s: string) => { const b = Buffer.from(s); int(b.length); parts.push(b) }
  for (const { id, files, mode, runs = [{ main: 'Main' }] } of jobs) {
    text(id)
    int(mode === 'record' ? 1 : mode === 'guard' ? 2 : 0)
    int(Object.keys(files).length)
    for (const [name, content] of Object.entries(files)) { text(name); text(content) }
    int(runs.length)
    for (const run of runs) { text(run.main); text(run.stdin ?? '') }
  }
  return Buffer.concat(parts)
}

function decode(data: Buffer) {
  let at = 0
  const int = () => { at += 4; return data.readInt32BE(at - 4) }
  const text = () => { const n = int(); at += n; return data.toString('utf8', at - n, at) }
  const list = <T>(read: () => T) => Array.from({ length: int() }, read)
  const results = new Map<string, Result>()
  while (at < data.length) {
    const id = text()
    const errors = list(() => ({ file: text(), line: int(), code: text(), message: text() }))
    const runs = list(() => ({
      output: text(),
      failure: text(),
      events: text().split(';').filter(Boolean).map((e) => { const [file, line, printed] = e.split(':'); return { file, line: +line, printed: +printed } }),
      trace: text(),
    }))
    results.set(id, { errors, runs })
  }
  return results
}

function runBatch(classes: string, jobs: Job[]) {
  return new Promise<Map<string, Result>>((resolve, reject) => {
    const cwd = mkdtempSync(path.join(tmpdir(), 'programs-'))
    const child = spawn(`${jdk}/bin/java`, ['-Dfile.encoding=UTF-8', '-Xverify:all', '-cp', `${classes}:${jdk}/lib/tools.jar`, 'Harness', cwd], { cwd, env, stdio: ['pipe', 'pipe', 'inherit'] })
    const chunks: Buffer[] = []
    child.stdout.on('data', (c) => chunks.push(c))
    child.on('error', reject)
    child.on('close', (code) => (code ? reject(new Error(`Harness exited with ${code}`)) : resolve(decode(Buffer.concat(chunks)))))
    child.stdin.end(encode(jobs))
  })
}

export async function runOnJdk8(jobs: Job[], workers = 3) {
  const classes = buildHarness()
  const batches = Array.from({ length: Math.min(workers, jobs.length) }, (_, w) => jobs.filter((_, i) => i % workers === w))
  const results = await Promise.all(batches.map((batch) => runBatch(classes, batch)))
  return new Map(results.flatMap((r) => [...r]))
}
