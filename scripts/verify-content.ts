import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { topics as allTopics } from '../content/index.ts'
import { lineNumber, snippetFiles, testsFile } from '../content/snippets.ts'
import type { ClassBox, Files, Guide, Mistake, Problem, Question, Text, Topic } from '../content/types.ts'
import { compileErrors } from '../content/compile-errors.ts'
import { legend } from '../content/diagrams.ts'
import { differences } from '../content/differences.ts'
import { project } from '../content/project.ts'
import { runtimeErrors } from '../content/runtime-errors.ts'
import { CLASS_INFO, readDiagram, typeNames } from './diagram.ts'
import { compiledBy, runOnJdk8, type Job, type Result, type Run } from './jdk.ts'

const write = process.argv.includes('--write')
/** Topic ids limit the run to those topics, which is quicker while writing content. */
const only = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const topics = only.length ? allTopics.filter((t) => only.includes(t.id)) : allTopics
const recordedDir = path.join(import.meta.dirname, '../content/recorded')
const classInfo = readFileSync(path.join(import.meta.dirname, '../java/diagram/ClassInfo.java'), 'utf8')
const jobs: Job[] = []
const checks: ((results: Map<string, Result>) => void)[] = []
const problems: string[] = []
const recorded: Record<string, Record<string, unknown>> = {}

const fail = (id: string, message: string) => void problems.push(`${id}: ${message}`)

function run(id: string, files: Files, check: (result: Result) => void, options: Partial<Job> = {}) {
  jobs.push({ id, files, ...options })
  checks.push((results) => {
    try { check(results.get(id)!) } catch (e) { fail(id, (e as Error).message) }
  })
}

const outcome = ({ errors, runs: [first] }: Result) =>
  errors.length ? 'does not compile' : first.failure === 'timeout' ? 'never ends' : first.failure ? 'crashes' : 'runs'

function expectRuns(id: string, result: Result) {
  if (outcome(result) !== 'runs') fail(id, `expected it to run, but it ${outcome(result)}: ${result.errors[0]?.message ?? result.runs[0].failure}`)
  return result.runs[0]?.output ?? ''
}

function checkText(id: string, text: Text) {
  if (!text.en.trim() || !/[\u0600-\u06ff]/.test(text.ar)) fail(id, 'needs English and Arabic')
  for (const [language, value] of Object.entries(text)) if ((value.split('`').length - 1) % 2) fail(id, `unbalanced backticks (${language})`)
  const terms = (s: string) => (s.match(/`[^`]+`/g) ?? []).length
  if (terms(text.en) > 0 && terms(text.ar) === 0) fail(id, 'Arabic lost the code terms')
}

function checkCode(id: string, files: Files) {
  for (const [name, code] of Object.entries(files))
    code.split('\n').forEach((line, i) => line.length > 72 && fail(id, `${name}:${i + 1} has ${line.length} characters, the phone limit is 72`))
}

function checkQuestion(topic: Topic, q: Question) {
  const id = `${topic.id}/${q.id}`
  checkText(id, q.why)
  if (q.options.length < 3 || !(q.answer in q.options) || new Set(q.options).size !== q.options.length) fail(id, 'bad options')
  if (q.proof && !q.code) return fail(id, 'proof without code')
  if (!q.code) return
  const files = snippetFiles(q.code)
  checkCode(id, files)
  run(id, files, (result) => {
    if (q.proof === 'output') {
      const output = expectRuns(id, result).trimEnd()
      if (q.options[q.answer] !== output) fail(id, `answer is ${JSON.stringify(q.options[q.answer])} but Java prints ${JSON.stringify(output)}`)
    } else if (q.proof) {
      if (outcome(result) !== q.proof) fail(id, `expected "${q.proof}", got "${outcome(result)}"`)
    } else expectRuns(id, result)
  })
}

function checkMistake(id: string, m: Mistake) {
  checkText(id, m.why)
  let right = ''
  run(`${id}/right`, snippetFiles(m.right), (r) => { right = expectRuns(`${id}/right`, r) })
  run(`${id}/wrong`, snippetFiles(m.wrong), (r) => {
    const actual = outcome(r)
    if (m.result === 'wrong output' ? actual !== 'runs' || r.runs[0].output === right : actual !== m.result) fail(id, `expected "${m.result}", got "${actual}" ${r.errors[0]?.message ?? ''}`)
  })
}

/** The boxes appear in the result once the program has run. Programs with fewer than `least` types get no diagram. */
function diagramOf(id: string, files: Files, least: number) {
  const result: { diagram?: ClassBox[] } = {}
  const names = typeNames(files)
  if (names.length >= least) {
    run(`${id}/diagram`, { ...files, [`${CLASS_INFO}.java`]: classInfo }, (r) => {
      result.diagram = readDiagram(expectRuns(`${id}/diagram`, r), files)
    }, { runs: [{ main: CLASS_INFO, stdin: names.join(' ') }] })
  }
  return result
}

function checkProblem(topic: Topic, p: Problem) {
  const id = `${topic.id}/${p.id}`
  p.hints.forEach((h, i) => checkText(`${id}/hint${i + 1}`, h))
  checkText(id, p.note)
  checkCode(id, { ...p.starter, ...p.solution })
  const tests = testsFile(p.tests)
  const runs = p.tests.map((t, i) => ({ main: `Test${i + 1}`, stdin: t.stdin }))
  let expected: string[] = []
  const design = diagramOf(id, { ...p.starter, ...p.solution }, 2)
  run(`${id}/solution`, { ...p.starter, ...p.solution, 'Tests.java': tests }, (r) => {
    if (r.errors.length) return fail(id, `solution does not compile: ${r.errors[0].file}:${r.errors[0].line} ${r.errors[0].message}`)
    r.runs.forEach((t, i) => {
      if (t.failure) fail(id, `solution fails test ${i + 1}: ${t.failure}`)
      if (!t.output.trim()) fail(id, `test ${i + 1} prints nothing`)
    })
    expected = r.runs.map((t) => t.output)
    save(topic, p.id, p, { tests: expected, ...design })
  }, { runs })
  run(`${id}/starter`, p.starter, (r) => {
    if (r.errors.length) fail(id, `starter does not compile: ${r.errors[0].file}:${r.errors[0].line} ${r.errors[0].message}`)
  }, { runs: [] })
  run(`${id}/starter-tests`, { ...p.starter, 'Tests.java': tests }, (r) => {
    if (!r.errors.length && r.runs.every((t, i) => !t.failure && t.output === expected[i])) fail(id, 'starter already passes every test')
  }, { runs })
}

function checkGuide(topic: Topic, guide: Guide) {
  const id = `${topic.id}/guide`
  const names = guide.cards.map((c) => c.name)
  const outputs: Record<string, string> = {}
  checkText(id, guide.intro)
  for (const use of [...guide.steps.map((s) => s.use), ...names]) if (names.filter((n) => n === use).length !== 1) fail(id, `${use} needs one card`)
  for (const card of guide.cards) {
    checkText(`${id}/${card.name}`, card.say)
    checkCode(`${id}/${card.name}`, snippetFiles(card.code))
    run(`${id}/${card.name}`, snippetFiles(card.code), (r) => {
      outputs[card.name] = expectRuns(`${id}/${card.name}`, r).trim()
      save(topic, 'guide', guide.cards.map((c) => c.code), { outputs })
    })
  }
  for (const q of guide.quiz) checkQuestion(topic, q)
}

const hash = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex').slice(0, 12)
const save = (topic: Topic, id: string, source: unknown, value: object) => void ((recorded[topic.id] ??= {})[id] = { source: hash(source), ...value })

for (const topic of topics) {
  recorded[topic.id] = {}
  const { lesson } = topic
  checkText(`${topic.id}/intro`, lesson.intro)
  checkText(`${topic.id}/example`, lesson.example.notes)
  lesson.sections.forEach((s, i) => {
    const id = `${topic.id}/section${i + 1}`
    checkText(id, s.body)
    if (s.code) {
      checkCode(id, { snippet: s.code })
      run(id, snippetFiles(s.code), (r) => void expectRuns(id, r))
    }
  })
  checkCode(`${topic.id}/example`, lesson.example.files)
  const example = diagramOf(`${topic.id}/example`, lesson.example.files, 1)
  run(`${topic.id}/example`, lesson.example.files, (r) => save(topic, 'example', lesson.example.files, { output: expectRuns(`${topic.id}/example`, r), ...example }))
  lesson.mistakes.forEach((m, i) => checkMistake(`${topic.id}/mistake${i + 1}`, m))
  for (const q of [...lesson.check, ...topic.quiz]) checkQuestion(topic, q)

  for (const trace of topic.traces) {
    const id = `${topic.id}/${trace.id}`
    trace.steps.forEach((s, i) => checkText(`${id}/step${i + 1}`, s.say))
    checkCode(id, trace.files)
    let plain = ''
    run(`${id}/plain`, trace.files, (r) => { plain = expectRuns(id, r) })
    run(id, trace.files, (r) => {
      const { output, events } = r.runs[0]
      if (output !== plain) fail(id, 'recording changed the output')
      let from = 0
      const hits = trace.steps.map((step, i) => {
        const where = lineNumber(trace.files, step.line, step.nth)
        const hit = events.findIndex((e, at) => at >= from && e.file === where.file && e.line === where.line)
        if (hit < 0) throw new Error(`step ${i + 1} (${step.line}) never runs after step ${i}`)
        from = hit + 1
        return { ...where, before: events[hit].printed }
      })
      const bytes = Buffer.from(output)
      const steps = hits.map(({ file, line }, i) => ({ file, line, output: bytes.toString('utf8', 0, hits[i + 1]?.before ?? bytes.length) }))
      save(topic, trace.id, { files: trace.files, lines: trace.steps.map((s) => [s.line, s.nth]) }, { output, steps })
    }, { mode: 'record' })
  }

  for (const bug of topic.bugs) {
    const id = `${topic.id}/${bug.id}`
    checkText(id, bug.why)
    checkCode(id, bug.files)
    const where = lineNumber(bug.files, bug.line)
    const fixed = { ...bug.files, [where.file]: bug.files[where.file].split('\n').map((l, i) => (i + 1 === where.line ? l.replace(/\S.*/, () => bug.fix) : l)).join('\n') }
    let good = ''
    run(`${id}/fixed`, fixed, (r) => { good = expectRuns(`${id}/fixed`, r) })
    run(id, bug.files, (r) => {
      const actual = outcome(r)
      if (bug.result === 'wrong output' ? actual !== 'runs' || r.runs[0].output === good : actual !== bug.result) fail(id, `expected "${bug.result}", got "${actual}"`)
      save(topic, bug.id, { files: bug.files, line: bug.line, fix: bug.fix }, {
        ...where,
        expected: good,
        actual: r.errors.length ? r.errors.map((e) => `${e.file}:${e.line}: error: ${e.message}`).join('\n') : r.runs[0].output + (r.runs[0].failure && `Exception in thread "main" ${r.runs[0].failure}\n`),
      })
    })
  }

  for (const p of topic.problems) checkProblem(topic, p)
  if (topic.guide) checkGuide(topic, topic.guide)
  const ids = [...lesson.check, ...topic.quiz, ...topic.traces, ...topic.bugs, ...topic.problems, ...topic.guide?.quiz ?? []].map((x) => x.id)
  ids.filter((id, i) => ids.indexOf(id) !== i).forEach((id) => fail(topic.id, `duplicate id ${id}`))
}

if (!only.length) {
  for (const [code, entry] of Object.entries(compileErrors)) {
    checkText(`error ${code}`, entry.say)
    run(`error ${code}`, snippetFiles(entry.sample), (r) => {
      if (!r.errors.some((e) => e.code === `compiler.err.${code}`)) fail(`error ${code}`, `sample gives ${r.errors.map((e) => e.code).join(', ') || 'no error'}`)
    })
  }

  for (const [name, entry] of Object.entries(runtimeErrors)) {
    checkText(`exception ${name}`, entry.say)
    run(`exception ${name}`, snippetFiles(entry.sample), (r) => {
      const actual = r.errors[0]?.message ?? r.runs[0].failure
      if (!new RegExp(`\\.${name}\\b`).test(actual)) fail(`exception ${name}`, `sample gives ${actual || 'no exception'}`)
    })
  }
  for (const d of differences) checkText(`difference ${d.id}`, d.say)
  for (const part of [...legend, ...project]) checkText(part.title, part.say)

  const casesDir = path.join(import.meta.dirname, '../java/cases')
  for (const name of readdirSync(casesDir)) {
    const names = readdirSync(path.join(casesDir, name))
    const read = (f: string) => readFileSync(path.join(casesDir, name, f), 'utf8')
    jobs.push({ id: `case ${name}`, files: Object.fromEntries(names.filter((f) => f.endsWith('.java')).map((f) => [f, read(f)])), runs: [{ main: 'Main', stdin: names.includes('stdin.txt') ? read('stdin.txt') : '' }] })
  }
}

/** The browser changes compiled classes before running them. On a real JDK that must never change what a program does. */
const guarded = jobs.filter((j) => j.mode !== 'record').map((j) => ({ ...j, id: `guard ${j.id}`, mode: 'guard' as const }))

const results = await runOnJdk8([...jobs, ...guarded])
for (const { id } of guarded) {
  const plain = results.get(id.slice(6))!.runs
  results.get(id)!.runs.forEach((run, i) => {
    const facts = (r: Run) => (/^timeout$|TimeLimit$/.test(r.failure) ? 'timeout' : r.failure.includes('StackOverflow') ? r.failure : JSON.stringify([r.output, r.failure, r.trace], null, 1)).replace(/@[0-9a-f]{5,8}\b/g, '@')
    if (facts(run) !== facts(plain[i])) fail(id, `differs from plain Java:\n${facts(plain[i])}\n${facts(run)}`)
  })
}
for (const check of checks) check(results)

/** The launcher changes a few classes of javac, so that a compile leaves no memory behind. What javac makes must stay the same, to the byte. */
const [changed, original] = [true, false].map((launcher) => compiledBy(launcher, jobs))
jobs.forEach(({ id }, i) => { if (changed[i] !== original[i]) fail(id, `the changed javac gives something else:\n${original[i]}\n${changed[i]}`) })

for (const [id, values] of Object.entries(recorded)) {
  const file = path.join(recordedDir, `${id}.json`)
  const text = JSON.stringify(values, null, 1) + '\n'
  if (write && !problems.length) {
    mkdirSync(recordedDir, { recursive: true })
    writeFileSync(file, text)
  } else if (!write && (!existsSync(file) || readFileSync(file, 'utf8') !== text)) fail(id, 'recorded output is out of date, run "npm run record"')
}

for (const line of problems) console.error(`FAIL ${line}`)
const count = topics.map((t) => `${t.id}: ${t.lesson.check.length + t.quiz.length} questions, ${t.traces.length} traces, ${t.bugs.length} bugs, ${t.problems.length} problems`)
console.log(`${jobs.length + guarded.length} programs run on JDK 8, ${jobs.length} compiled with and without the changes to javac, ${problems.length} failures\n${count.join('\n')}`)
process.exit(problems.length ? 1 : 0)
