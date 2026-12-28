/**
 * Opens the built app in Chromium and checks every screen: 8 sizes, both languages, both themes, empty and with progress.
 * Then it uses the app: keyboard, exam after a reload, study sessions, the update from the data of Phase 1.1, two tabs, backups and recovery copies, themes, offline, the visualizer, failures of Java, and real Java in the code workspace.
 * Needs Playwright (npm root -g). ONLY=<text> runs only the uses with this text in their name. PART=1/3 runs the first third, so that parts can run at the same time. JAVA=0 skips the part that downloads CheerpJ. SHOTS=<dir> saves pictures.
 */
import { createServer } from 'node:http'
import { deepStrictEqual } from 'node:assert'
import { mkdir, readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import path from 'node:path'
import { topics } from '../content/index.ts'
import { visualizerUses } from './ui-visualizer.mjs'

const { chromium } = createRequire(import.meta.url)('playwright')
const root = path.join(import.meta.dirname, '../dist')
const backup = path.join(import.meta.dirname, '../src/lib/backup-v1.json')
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.webmanifest': 'application/manifest+json' }
const { SHOTS } = process.env
if (SHOTS) await mkdir(SHOTS, { recursive: true })

const server = createServer(async (req, res) => {
  const name = decodeURIComponent(new URL(req.url, 'http://x').pathname)
  try {
    const body = await readFile(path.join(root, name.endsWith('/') ? `${name}index.html` : name))
    const type = { 'content-type': mime[path.extname(name) || '.html'] ?? 'application/octet-stream', 'accept-ranges': 'bytes' }
    const range = /bytes=(\d+)-(\d*)/.exec(req.headers.range ?? '')
    if (!range) return void res.writeHead(200, { ...type, 'content-length': body.length }).end(req.method === 'HEAD' ? undefined : body)
    const from = +range[1]
    const to = Math.min(range[2] ? +range[2] : body.length - 1, body.length - 1)
    res.writeHead(206, { ...type, 'content-range': `bytes ${from}-${to}/${body.length}`, 'content-length': to - from + 1 }).end(body.subarray(from, to + 1))
  } catch { res.writeHead(404).end() }
})
await new Promise((r) => server.listen(0, '127.0.0.1', r))
const origin = `http://127.0.0.1:${server.address().port}/`
const NOW = new Date('2026-12-28T07:00:00Z')

const results = []
const check = (name, ok, detail = '') => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok || !detail ? '' : `\n      ${detail}`}`) }

const browser = await chromium.launch()

async function open({ width, height, lang = 'en', theme = 'dark', full = false, worker = false, clock = true, before }) {
  const phone = width < 700
  const context = await browser.newContext({ viewport: { width, height }, isMobile: phone, hasTouch: phone, colorScheme: theme, locale: lang === 'ar' ? 'ar-SA' : 'en-US', serviceWorkers: worker ? 'allow' : 'block' })
  const page = await context.newPage()
  page.setDefaultTimeout(8000)
  const errors = []
  // With blocked service workers the registration is empty. That happens only in this test.
  page.on('pageerror', (e) => { if (!/reading 'waiting'/.test(e.message)) errors.push(e.message) })
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
  if (clock) await page.clock.install({ time: NOW })
  await before?.(page)
  await page.goto(origin)
  await page.waitForSelector('main h1')
  if (full) await restore(page, lang)
  return { page, context, errors }
}
async function restore(page, lang) {
  await page.goto(`${origin}#/settings`)
  await page.setInputFiles('input[type=file]', backup)
  await page.click('.notice .primary')
  await page.waitForSelector('main [role=status]')
  if (lang === 'ar') await page.locator('.choice label:has-text("العربية")').first().click()
}
const picture = async (page, name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage: true }) }
const expectEqual = (now, wanted, what) => { try { deepStrictEqual(now, wanted) } catch (e) { throw new Error(`${what}: ${e.message}`) } }

/** Everything in the real IndexedDB, without the recovery copies. */
const database = (page) => page.evaluate(() => new Promise((resolve, reject) => {
  const opening = indexedDB.open('cs102')
  opening.onerror = () => reject(opening.error)
  opening.onsuccess = () => {
    const tx = opening.result.transaction(['attempts', 'drafts', 'exams', 'settings'])
    const get = { attempts: tx.objectStore('attempts').getAll(), drafts: tx.objectStore('drafts').getAll(), exams: tx.objectStore('exams').getAll(), settings: tx.objectStore('settings').get('main'), learning: tx.objectStore('settings').get('learning') }
    tx.oncomplete = () => { opening.result.close(); resolve(Object.fromEntries(Object.entries(get).map(([name, request]) => [name, request.result]))) }
  }
}))
const sizes = ({ attempts, drafts, exams }) => [attempts.length, drafts.length, exams.length]
const saved = JSON.parse(await readFile(backup, 'utf8'))
/** Chooses a changed copy of the backup in Settings. */
const choose = async (page, change) => {
  const data = structuredClone(saved)
  change(data)
  await visit(page, 'settings')
  await page.setInputFiles('input[type=file]', { name: 'progress.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(data)) })
}
const fewer = (b) => { b.attempts = b.attempts.slice(0, 5).map(({ exam: _, ...a }) => a); b.drafts = b.drafts.slice(0, 2); b.exams = [] }
/** The file from the independent review. */
const reported = (b) => { b.attempts = b.attempts.slice(0, 1); b.settings.presets = { 'quiz-1': { minutes: 20 } } }

/** A Java that starts and warms up well. After that `run` decides what a program gets. Every frame counts as a new one. */
const fakeJava = (run) => async (page) => {
  let frames = 0
  await page.route('**/java/frame.html', (route) => route.fulfill({ contentType: 'text/html', body: `<script>
    const frame = ${++frames}; let warm = false
    const send = (m) => parent.postMessage(m, location.origin)
    onmessage = ({ data: { id, method, args } }) => {
      if (method === 'compile') return send({ id, value: '' })
      if (!warm) { warm = true; return send({ id, value: 'ok\\u0001\\u0001\\u0001' }) }
      const value = (${run})(frame, args[0]); if (value !== undefined) send({ id, value })
    }
    send({ type: 'ready' })
  </script>` }))
}

/**
 * One problem in an exam that runs from 50 to 70 minutes after NOW, with a right program in it.
 * Java stops answering in the first frame of a page, and from the second one on it works. `java(0)` works at once.
 */
async function openExam(lang, before) {
  const tests = JSON.parse(await readFile(path.join(import.meta.dirname, '../content/recorded/arrays-2d.json'), 'utf8')).p1.tests
  const java = (lost) => fakeJava(`(frame, name) => { if (frame <= ${lost}) return; send({ type: 'output', stream: 1, text: (${JSON.stringify(tests)})[+name.slice(4) - 1] }); return 'ok\\u0001\\u0001\\u0001' }`)
  const opened = await open({ width: 1440, height: 900, lang, before: before ?? java(1) })
  const problem = topics.find((t) => t.id === 'arrays-2d').problems[0]
  await older(opened.page, (d) => {
    d.settings = { ui: lang }
    d.attempts = []
    d.drafts = [{ id: 'arrays-2d/p1', files: problem.starter, hints: 0, tried: ['a', 'b'] }]
    d.exams = [{ id: 'quiz-1-7', preset: 'quiz-1', startedAt: NOW.getTime() + 3000_000, minutes: 20, items: [{ kind: 'problem', topic: 'arrays-2d', item: 'p1', points: 4, files: problem.solution }] }]
  })
  return { ...opened, java }
}
/** A Java that gives the right output of arrays-2d/p1, but keeps the first program until the test lets it go. */
const P1 = JSON.parse(await readFile(path.join(import.meta.dirname, '../content/recorded/arrays-2d.json'), 'utf8')).p1.tests
const heldJava = () => fakeJava(`(frame, name) => {
  const answer = () => { window.answered = (window.answered ?? 0) + 1; send({ type: 'output', stream: 1, text: (${JSON.stringify(P1)})[+name.slice(4) - 1] }); send({ id, value: 'ok\\u0001\\u0001\\u0001' }) }
  if (window.free) answer(); else window.held = answer
}`)
const isHeld = (page) => page.waitForFunction(() => document.querySelector('iframe[title=Java]')?.contentWindow.held)
/** Every test program answers, and the app has handled the last answer. `database` then waits for everything that it saves. */
const letGo = async (page) => {
  await page.evaluate(() => { const java = document.querySelector('iframe[title=Java]').contentWindow; java.free = true; java.held() })
  await page.waitForFunction((n) => document.querySelector('iframe[title=Java]').contentWindow.answered === n, P1.length)
  await page.evaluate(() => new Promise((resolve) => { const { port1, port2 } = new MessageChannel(); port1.onmessage = resolve; port2.postMessage(0) }))
}
const exported = async (page) => {
  await visit(page, 'settings')
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /^(Export progress|تصدير التقدم)$/ }).click()])
  return readFile(await file.path())
}
const importFile = async (page, buffer) => {
  await visit(page, 'settings')
  await page.setInputFiles('input[type=file]', { name: 'progress.json', mimeType: 'application/json', buffer })
  await page.click('.preview .primary')
  await page.waitForSelector('.backup [role=status]')
}
/** The content of a backup file or of the database, with every id and value, without what is different by nature. */
const plain = ({ savedAt: _, format: _f, version: _v, attempts, learning, ...rest }) => ({ ...rest, attempts: attempts.map(({ key: _, ...a }) => a), learning: learning ?? { version: 2, sessions: [], skipped: {} } })
const expectFile = (text, wanted, what) => {
  const now = JSON.parse(text)
  if (`${sizes(now)}` !== `${sizes(wanted)}`) throw new Error(`${what}: the file has ${sizes(now)}, saved are ${sizes(wanted)}`)
  expectEqual(JSON.parse(JSON.stringify(plain(now))), JSON.parse(JSON.stringify(plain(wanted))), what)
}
/**
 * A second tab that stops right after it has asked for the answers of its first load, before it asks for anything else.
 * It goes on when `replace` has asked for its own transaction in the first tab. So the order is always the same and nothing waits for a time.
 * With `channel` it gets the exams only after the message about the replacement has gone past.
 */
async function openDuring(page, replace, { channel }) {
  const other = await page.context().newPage()
  other.setDefaultTimeout(8000)
  let reached, go
  const stopped = new Promise((r) => { reached = r })
  const released = new Promise((r) => { go = r })
  await other.route('**/hold', async (route) => { reached(); await released; await route.fulfill({ body: 'go' }) })
  await other.addInitScript((listens) => {
    if (!listens) delete window.BroadcastChannel
    if (listens) {
      const heard = new Promise((resolve) => {
        const task = (next) => { const { port1, port2 } = new MessageChannel(); port1.onmessage = next; port2.postMessage(0) }
        new BroadcastChannel('cs102').addEventListener('message', ({ data }) => { if (data === 'replaced') task(() => task(resolve)) })
      })
      const getAll = IDBObjectStore.prototype.getAll
      let first = !sessionStorage.opened
      sessionStorage.opened = 1
      IDBObjectStore.prototype.getAll = function (...args) {
        const request = getAll.apply(this, args)
        if (!first || this.name !== 'exams' || this.transaction.mode !== 'readonly') return request
        first = false
        const add = request.addEventListener.bind(request)
        request.addEventListener = (type, listener, ...more) => add(type, type === 'success' ? (e) => heard.then(() => listener(e)) : listener, ...more)
        return request
      }
    }
    const real = IDBDatabase.prototype.transaction
    let held = false
    IDBDatabase.prototype.transaction = function (names, mode, ...rest) {
      const tx = real.call(this, names, mode, ...rest)
      if (held || mode === 'readwrite' || ![names].flat().includes('attempts')) return tx
      held = true
      const wait = new XMLHttpRequest()
      wait.open('GET', 'hold', false)
      wait.send()
      return tx
    }
  }, channel)
  await other.clock.install({ time: NOW })
  await page.evaluate(() => {
    const real = IDBDatabase.prototype.transaction
    IDBDatabase.prototype.transaction = function (names, mode, ...rest) {
      const tx = real.call(this, names, mode, ...rest)
      if (mode === 'readwrite' && [names].flat().length === 4) window.replacing = true
      return tx
    }
  })
  let loads = 0
  const again = new Promise((r) => { other.on('load', () => { if (++loads === 2) r(true) }) })
  const opening = other.goto(`${origin}#/settings`)
  await stopped
  await replace()
  await page.waitForFunction(() => window.replacing)
  go()
  await opening
  return { other, again: () => Promise.race([again, new Promise((r) => { setTimeout(r, 3000, false) })]) }
}
const finishExam = async (page) => {
  await visit(page, 'exam/quiz-1-7')
  await page.click('text=Review and finish')
  await page.click('text=Finish the exam')
}
/** What can go wrong here, short enough for a message. */
const brief = ({ attempts, drafts, exams }) => JSON.stringify({ finished: exams.map((e) => e.finishedAt !== undefined), scores: exams.map((e) => e.items[0].score ?? null), answers: attempts.length, mine: [...exams.map((e) => e.items[0]), ...drafts].map((x) => Object.values(x.files).join().includes('my own code')) })
const expectSame = async (page, wanted, what) => {
  const now = await database(page)
  if (brief(now) !== brief(wanted)) throw new Error(`${what}: ${brief(now)} instead of ${brief(wanted)}`)
  expectEqual(now, wanted, what)
}

const showSolution = async (page) => {
  await visit(page, 't/arrays-2d/problem/p1')
  await page.getByRole('button', { name: /^(Show the solution|اعرض الحل)$/ }).click()
  await visit(page, '')
}
const loseJava = async (page) => {
  await page.waitForSelector('main [role=status]')
  await page.waitForTimeout(500)
  await page.clock.fastForward(16_000)
  await page.waitForSelector('[role=alert]')
  const { attempts, exams } = await database(page)
  expectEqual([attempts, exams[0].items[0].score], [[], undefined], 'an answer or a grade without Java')
}
const submitWithoutJava = async (page) => {
  await visit(page, 'exam/quiz-1-7')
  await page.click('text=Review and finish')
  await page.click('text=Finish the exam')
  await loseJava(page)
}
/** Opens the report, where Java now works, and compares what is saved and what the topic shows. */
async function expectGraded(page, { lang, at, independent, note }) {
  await visit(page, 'exam/quiz-1-7')
  await page.waitForFunction(() => document.querySelector('main h1')?.textContent.includes('100%'), undefined, { timeout: 20_000 })
  const { attempts, exams } = await database(page)
  const noted = await page.locator('main', { hasText: lang === 'ar' ? 'درجتك تبقى كما هي' : 'Your points stay' }).count() > 0
  await picture(page, `exam-late-${lang}-${independent.slice(0, -1)}`)
  await visit(page, 't/arrays-2d')
  await page.click('.topic-mastery > summary')
  const shown = (await page.locator('.numbers > div').nth(2).innerText()).match(/\d+%/)?.[0]
  const [now, wanted] = [
    { score: exams[0].items[0].score, right: attempts.map((a) => a.correct), minutesLate: attempts.map((a) => Math.round((a.at - at) / 60_000)), independent: shown, note: noted },
    { score: 4, right: [true], minutesLate: [0], independent, note },
  ].map((x) => JSON.stringify(x))
  if (now !== wanted) throw new Error(`${now} instead of ${wanted}`)
}

const visit = async (page, route) => { await page.evaluate((r) => { location.hash = `#/${r}` }, route); await page.waitForTimeout(120) }

const SIZES = [[375, 812], [390, 844], [430, 932], [768, 1024], [1366, 768], [1440, 900], [1920, 1080], [2560, 1440]]
const SCREENS = {
  today: '', path: 'topics', topic: 't/polymorphism', lesson: 't/arrays-2d/lesson/2', quiz: 't/arrays-2d/question', trace: 't/inheritance-1/trace/t1', bug: 't/class-design-1/bug/b1',
  workspace: 't/arrays-2d/problem/p1', guide: 't/collections/guide', mistakes: 'review', review: 'review/today', exams: 'exam', report: 'exam/quiz-1-1798268400000', skills: 'skills', concept: 'skills/int-division', study: 'study', project: 'project', diagrams: 'diagrams', settings: 'settings',
}

/** Things a person would notice: sideways scrolling, text cut off by its button, controls without a name or too small to touch. */
const inspect = () => {
  const problems = []
  const wide = document.documentElement.scrollWidth - innerWidth
  if (wide > 0) problems.push(`scrolls sideways by ${wide}px`)
  if (!document.querySelector('main h1, main h2, main h3')) problems.push('no heading')
  for (const el of document.querySelectorAll('a[href], button, input:not([type=file]), textarea')) {
    const box = el.getBoundingClientRect()
    if (!box.width || !box.height || el.closest('[inert], dialog:not([open])')) continue
    const label = (el.getAttribute('aria-label') ?? el.textContent ?? '').trim() || el.labels?.[0]?.textContent || el.getAttribute('placeholder')
    if (!label) problems.push(`no name: ${el.outerHTML.slice(0, 80)}`)
    const inText = el.matches('p a, li > a, label a, .skip') || el.closest('.cm-editor')
    if (!inText && box.height < 24 && !el.matches('input')) problems.push(`only ${Math.round(box.height)}px high: ${label}`)
    if (el.matches('.primary, .secondary') && el.scrollWidth > el.clientWidth + 1) problems.push(`text cut off: ${label}`)
    if (el.matches('.side-topics a') && [...el.children].some((c) => c.scrollWidth > c.clientWidth + 1)) problems.push(`title cut off: ${label}`)
    if (box.right > innerWidth + 1 || box.left < -1) { if (!el.closest('.lines, .editor, .file-tabs, .skip, .picture') && !el.matches('.skip')) problems.push(`outside the screen: ${label}`) }
  }
  return problems
}

/** Puts data in the database as an older version left it. Then the page loads again. */
async function older(page, change = () => {}) {
  const data = structuredClone(saved)
  change(data)
  await page.evaluate((d) => new Promise((resolve, reject) => {
    const opening = indexedDB.open('cs102')
    opening.onsuccess = () => {
      const tx = opening.result.transaction(['attempts', 'drafts', 'exams', 'settings'], 'readwrite')
      for (const name of ['attempts', 'drafts', 'exams', 'settings']) tx.objectStore(name).clear()
      for (const a of d.attempts) tx.objectStore('attempts').put(a)
      for (const x of d.drafts) tx.objectStore('drafts').put(x)
      for (const e of d.exams) tx.objectStore('exams').put(e)
      tx.objectStore('settings').put(d.settings, 'main')
      tx.oncomplete = () => { opening.result.close(); resolve() }
      tx.onerror = () => reject(tx.error)
    }
  }), data)
  await page.reload()
  await page.waitForSelector('main h1')
  return data
}
const place = async (page) => (await page.locator('.session-bar p span').innerText()).trim()
const startSession = async (page, minutes) => {
  await visit(page, 'study')
  if (minutes) await page.click(`.chips button:has-text("${minutes}")`)
  await page.click('.plan + button')
  await page.waitForSelector('.session-bar')
}

async function layout([width, height], lang, theme, full) {
  const name = `${width}x${height} ${lang} ${theme} ${full ? 'with progress' : 'empty'}`
  const { page, context, errors } = await open({ width, height, lang, theme, full })
  const found = []
  for (const [screen, route] of Object.entries(SCREENS)) {
    await visit(page, route)
    for (const p of await page.evaluate(inspect)) found.push(`${screen}: ${p}`)
    if (await page.evaluate(() => document.documentElement.dir) !== (lang === 'ar' ? 'rtl' : 'ltr')) found.push(`${screen}: wrong direction`)
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${width}-${lang}-${theme}-${full ? 'full' : 'empty'}-${screen}.png`) })
  }
  await startSession(page)
  for (let i = 0; i < 5 && await page.locator('.session-bar').count(); i++) {
    for (const p of await page.evaluate(inspect)) found.push(`session step ${i + 1}: ${p}`)
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${width}-${lang}-${theme}-${full ? 'full' : 'empty'}-session-${i + 1}.png`) })
    await page.click('.session-bar button:first-of-type')
    await page.waitForTimeout(60)
  }
  if (await page.locator('.session-bar').count()) await page.click('.session-bar button:last-of-type')
  await page.waitForSelector('dl.numbers')
  for (const p of await page.evaluate(inspect)) found.push(`session summary: ${p}`)
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${width}-${lang}-${theme}-${full ? 'full' : 'empty'}-summary.png`) })
  // CheerpJ is not wanted in this part. Its messages about aborted loading are not about the layout.
  found.push(...errors.filter((e) => !/cheerpj|leaningtech|ERR_|Failed to load resource/i.test(e)))
  check(name, !found.length, found.join('\n      '))
  await context.close()
}

const uses = {
  async 'keyboard: search opens a topic'() {
    const { page, context } = await open({ width: 1440, height: 900 })
    await page.keyboard.press('Control+k')
    await page.keyboard.type('collections')
    await page.keyboard.press('Enter')
    await page.waitForFunction(() => location.hash === '#/t/collections')
    await context.close()
  },
  async 'keyboard: answer a question with arrows and Enter'() {
    const { page, context } = await open({ width: 1440, height: 900 })
    await visit(page, 't/arrays-2d/question')
    await page.focus('.option')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await page.waitForSelector('.option.right')
    await context.close()
  },
  async 'keyboard: the first Tab stop skips the menus'() {
    const { page, context } = await open({ width: 1440, height: 900 })
    await page.keyboard.press('Tab')
    await page.keyboard.press('Enter')
    if (await page.evaluate(() => document.activeElement?.id) !== 'main') throw new Error('focus is not in main')
    await context.close()
  },
  async 'an exam keeps its answers and its time after a reload'() {
    const { page, context } = await open({ width: 390, height: 844, lang: 'ar', clock: false })
    await visit(page, 'exam')
    await page.click('.preset .primary')
    await page.click('.option')
    await page.waitForTimeout(2200)
    const before = await page.textContent('.exam-bar time')
    await page.reload()
    await page.waitForSelector('.exam-bar')
    const after = await page.textContent('.exam-bar time')
    if (after > before || after === '20:00') throw new Error(`${before} became ${after}`)
    if (await page.locator('.option[aria-checked=true]').count() !== 1) throw new Error('the answer is gone')
    if (await page.locator('.exam-run').getAttribute('dir') !== 'ltr') throw new Error('exam is not left to right')
    await context.close()
  },
  async 'progress, theme and language survive a reload, all in IndexedDB'() {
    const { page, context } = await open({ width: 1440, height: 900, full: true })
    await page.locator('.choice label:has-text("Light")').click()
    await page.locator('.choice label:has-text("العربية")').first().click()
    await page.waitForTimeout(200)
    await page.reload()
    await page.waitForSelector('main h1')
    const now = await page.evaluate(() => ({ lang: document.documentElement.lang, theme: document.documentElement.dataset.theme, ground: getComputedStyle(document.documentElement).backgroundColor, local: localStorage.length, session: sessionStorage.length, cookies: document.cookie, text: document.querySelector('.settings')?.textContent }))
    if (now.lang !== 'ar' || now.theme !== 'light' || now.ground !== 'rgb(241, 244, 249)' || !now.text.includes('81')) throw new Error(JSON.stringify(now).slice(0, 300))
    if (now.local || now.session || now.cookies) throw new Error('something is stored outside IndexedDB')
    await context.close()
  },
  async 'backup: the damaged file from the review is refused, and all 81 answers stay'() {
    for (const [lang, words] of [['en', 'This progress file is damaged, so nothing was changed.'], ['ar', 'ملف التقدم هذا تالف، لذلك لم يتغير شيء.']]) {
      const { page, context, errors } = await open({ width: 390, height: 844, lang, full: true })
      const before = await database(page)
      expectEqual(sizes(before), [81, 11, 1], 'before')
      await choose(page, reported)
      await page.waitForSelector(`[role=alert]:has-text("${words}")`)
      if (await page.locator('.preview').count()) throw new Error('it offers to replace the progress')
      await picture(page, `backup-refused-${lang}`)
      expectEqual(await database(page), before, 'the database changed')
      await visit(page, 'exam')
      await page.waitForSelector('.preset')
      await page.reload()
      await page.waitForSelector('.preset')
      expectEqual(await database(page), before, 'the database changed after a reload')
      if (errors.length) throw new Error(errors.join())
      await context.close()
    }
  },
  async 'backup: preview, cancel, replace, reload, and back to the previous progress'() {
    for (const [lang, width] of [['en', 1440], ['ar', 390]]) {
      const { page, context } = await open({ width, height: 900, lang, full: true })
      const before = await database(page)
      await choose(page, fewer)
      await page.waitForSelector('.preview')
      const cells = await page.locator('.preview td').allInnerTexts()
      expectEqual(cells.filter(Boolean), ['81', '5', '11', '2', '1', '0'], 'preview')
      const date = await page.locator('.preview').innerText()
      if (!date.includes(new Date(saved.savedAt).getUTCFullYear())) throw new Error('no date in the preview')
      await picture(page, `backup-preview-${lang}`)
      await page.click('.preview .secondary')
      expectEqual(await database(page), before, 'cancel changed the database')
      await choose(page, fewer)
      await page.click('.preview .primary')
      await page.waitForSelector('main [role=status]')
      expectEqual(sizes(await database(page)), [5, 2, 0], 'after the import')
      await page.reload()
      await page.waitForSelector('.copies button')
      await picture(page, `backup-copies-${lang}`)
      await page.click('.copies button')
      await page.waitForSelector('.preview')
      expectEqual((await page.locator('.preview td').allInnerTexts()).filter(Boolean), ['5', '81', '2', '11', '0', '1'], 'preview of the copy')
      await page.click('.preview .primary')
      await page.waitForSelector('main [role=status]')
      expectEqual(await database(page), before, 'the previous progress is different')
      await page.reload()
      await page.waitForSelector('.copies button')
      expectEqual(await database(page), before, 'the previous progress is different after a reload')
      await context.close()
    }
  },
  async 'backup: nothing is replaced when the recovery copy can not be saved'() {
    const { page, context } = await open({ width: 390, height: 844, full: true })
    const before = await database(page)
    await page.evaluate(() => {
      const { put } = IDBObjectStore.prototype
      IDBObjectStore.prototype.put = function (value, key) { if (key === 'recovery') throw new DOMException('full', 'QuotaExceededError'); return key === undefined ? put.call(this, value) : put.call(this, value, key) }
    })
    await choose(page, fewer)
    await page.click('.preview .primary')
    await page.waitForSelector('[role=alert]:has-text("nothing was changed")')
    expectEqual(await database(page), before, 'the database changed')
    await context.close()
  },
  async 'settings damaged by an older version do not break the exam page'() {
    const { page, context, errors } = await open({ width: 390, height: 844, full: true })
    await page.evaluate(() => new Promise((resolve) => {
      const opening = indexedDB.open('cs102')
      opening.onsuccess = () => {
        const tx = opening.result.transaction('settings', 'readwrite')
        tx.objectStore('settings').put({ language: 'en', presets: { 'quiz-1': { minutes: 20 } }, grades: 5, plan: null }, 'main')
        tx.oncomplete = () => { opening.result.close(); resolve() }
      }
    }))
    for (const route of ['exam', '', 'topics', 'project', 'settings']) {
      await visit(page, route)
      await page.reload()
      await page.waitForSelector('main h1')
      if (await page.locator('main .raw').count()) throw new Error(`${route || 'today'} could not be shown`)
    }
    if (errors.length) throw new Error(errors.join())
    await context.close()
  },
  async 'a page that fails shows a message, and the other pages still work'() {
    const { page, context } = await open({ width: 390, height: 844, full: true })
    await page.evaluate(() => { Intl.DateTimeFormat = function () { throw new Error('made to fail') } })
    await visit(page, 'exam')
    await page.waitForSelector('main .raw:has-text("made to fail")')
    await visit(page, 'project')
    await page.waitForSelector('main textarea')
    await context.close()
  },
  async 'Java is lost: no answer is counted, the code stays, and the same button runs it again'() {
    for (const [lang, width, words] of [['en', 1440, 'Java stopped answering'], ['ar', 390, 'توقفت Java عن الاستجابة']]) {
      const { page, context } = await open({ width, height: 900, lang, before: fakeJava("(frame) => frame === 1 ? undefined : 'ok\\u0001\\u0001\\u0001'") })
      await visit(page, 't/arrays-2d/problem/p1')
      if (width < 1024) await page.click('.actions .primary')
      await page.waitForSelector('.cm-content')
      await page.click('.cm-content')
      await page.keyboard.press('Control+a')
      await page.keyboard.insertText('public class Main { /* my own code */ int mine = 12345; }')
      await page.keyboard.press('Control+Enter')
      await page.waitForSelector('.loading')
      await page.waitForTimeout(500)
      await page.clock.fastForward(16_000)
      await page.waitForSelector(`[role=alert]:has-text("${words}")`)
      await picture(page, `java-lost-${lang}`)
      await page.clock.fastForward(1000)
      const { attempts, drafts } = await database(page)
      expectEqual(attempts, [], 'an answer was saved')
      expectEqual(drafts.map((d) => [d.id, d.tried.length, d.files['Main.java'].includes('my own code')]), [['arrays-2d/p1', 0, true]], 'the draft')
      await page.click('[role=alert] .primary')
      await page.waitForSelector('.tests')
      // This Java prints nothing, so the tests fail. That is a real result and counts.
      expectEqual((await database(page)).attempts.map((a) => a.correct), [false], 'the second run')
      await context.close()
    }
  },
  async 'Java can not be downloaded: a clear message, and nothing is counted'() {
    const { page, context } = await open({ width: 390, height: 844, lang: 'ar', clock: false, before: (page) => page.route(/^https:/, (route) => route.abort()) })
    await visit(page, 't/arrays-2d/problem/p1')
    await page.click('.actions .primary')
    await page.waitForSelector('.cm-content')
    await page.click('.actions .primary')
    await page.waitForSelector('[role=alert]:has-text("تعذر تحميل Java")')
    await picture(page, 'java-download-ar')
    expectEqual((await database(page)).attempts, [], 'an answer was saved')
    await context.close()
  },
  async 'Java is lost while it grades an exam: the grade stays the same until it works'() {
    const { page, context } = await open({ width: 1440, height: 900, before: fakeJava("(frame) => frame === 1 ? undefined : 'ok\\u0001\\u0001\\u0001'") })
    const waiting = (b) => {
      const [exam] = b.exams
      for (const i of exam.items) if (i.kind === 'problem') { i.files = b.drafts.find((d) => d.id === `${i.topic}/${i.item}`)?.files ?? { 'Main.java': 'public class Main {}' }; delete i.score; delete i.detail }
      b.attempts = b.attempts.filter((a) => !a.exam)
    }
    await choose(page, waiting)
    await page.click('.preview .primary')
    await page.waitForSelector('main [role=status]')
    const before = await database(page)
    await visit(page, `exam/${before.exams[0].id}`)
    const title = await page.textContent('h1')
    await page.waitForTimeout(500)
    await page.clock.fastForward(16_000)
    await page.waitForSelector('[role=alert]:has-text("Java stopped answering")')
    await picture(page, 'java-lost-exam')
    expectEqual(await database(page), before, 'the exam or the answers changed')
    if (await page.textContent('h1') !== title) throw new Error('the grade changed')
    await page.click('[role=alert] .primary')
    await page.waitForFunction(() => !document.querySelector('[role=alert]') && !document.querySelector('main [role=status]'))
    const now = await database(page)
    expectEqual(now.exams[0].items.filter((i) => i.score === undefined).length, 0, 'without a grade after the second try')
    await context.close()
  },
  async 'study session: pause, reload, go on, skip, end, and a summary of what really happened'() {
    for (const [lang, width] of [['en', 1440], ['ar', 390]]) {
      const { page, context, errors } = await open({ width, height: 844, lang })
      await startSession(page, 15)
      const total = +(await place(page)).match(/\d+$/)[0]
      if (total < 3) throw new Error(`only ${total} steps`)
      await page.click('.dock .primary')
      if (!(await place(page)).startsWith('2')) throw new Error('the first step did not end')
      await page.click('.session-bar a')
      await page.waitForSelector('.call a.primary')
      await page.reload()
      await page.waitForSelector('.call a.primary')
      await page.click('.call a.primary')
      if (!(await place(page)).startsWith('2')) throw new Error(`it goes on at ${await place(page)}`)
      await page.click('.session-bar button:first-of-type')
      await page.click('.session-bar button:last-of-type')
      await page.waitForSelector('dl.numbers')
      const { attempts, learning } = await database(page)
      expectEqual(attempts, [], 'nothing was answered')
      expectEqual(learning.sessions.map((s) => [s.steps.map((x) => x.state).slice(0, 3), !!s.endedAt]), [[['done', 'skipped', undefined], true]], 'the session')
      expectEqual((await page.locator('dl.numbers dd').allInnerTexts()).slice(0, 4).map((x) => x.trim()), ['0', '0', '0', '0'], 'the summary')
      await picture(page, `session-summary-${lang}`)
      if (errors.some((e) => !/cheerpj|leaningtech|ERR_|Failed to load/i.test(e))) throw new Error(errors.join())
      await context.close()
    }
  },
  async 'study session: an answer is saved with its session, and closing the page loses nothing'() {
    const { page, context } = await open({ width: 390, height: 844 })
    await startSession(page, 15)
    for (let i = 0; i < 8 && !await page.locator('main .option').count(); i++) await page.click('.session-bar button:first-of-type')
    const before = await place(page)
    await page.click('main .option')
    await page.waitForSelector('.option.right')
    await page.waitForTimeout(100)
    await page.reload()
    await page.waitForSelector('.session-bar')
    if (await place(page) === before) throw new Error('an answered step is asked again')
    const { attempts, learning } = await database(page)
    expectEqual(attempts.map((a) => [a.session === learning.sessions[0].id, typeof a.id, typeof a.seconds]), [[true, 'string', 'number']], 'the answer')
    await context.close()
  },
  async 'advice: a reason, a link that works, and no to it brings something else'() {
    for (const lang of ['en', 'ar']) {
      const { page, context } = await open({ width: 390, height: 844, lang, full: true })
      await visit(page, '')
      const seen = new Set()
      for (let i = 0; i < 3; i++) {
        const text = await page.locator('.row.now .row-body h2').innerText()
        if (seen.has(text)) throw new Error(`${text} comes again`)
        seen.add(text)
        if ((await page.locator('.row.now .row-body h2 + p').innerText()).length < 20) throw new Error('no reason')
        await page.click('.advice-actions button')
        await page.waitForTimeout(80)
      }
      await page.reload()
      await page.waitForSelector('.advice-actions')
      if (seen.has(await page.locator('.row.now .row-body h2').innerText())) throw new Error('the no is forgotten after a reload')
      await page.click('.advice-actions .primary')
      await page.waitForFunction(() => location.hash.length > 3)
      await page.waitForSelector('main h1')
      await context.close()
    }
  },
  async 'mastery: a concept opens from the keyboard and says why it has this number'() {
    const { page, context } = await open({ width: 1440, height: 900, full: true })
    await visit(page, 'skills')
    await page.locator('.skill-topic summary').first().focus()
    await page.keyboard.press('Enter')
    await page.locator('.skill-topic[open] .concepts button').first().focus()
    await page.keyboard.press('Enter')
    await page.waitForFunction(() => /^#\/skills\/./.test(location.hash))
    await page.waitForSelector('.concepts .open button[aria-expanded=true]')
    await context.close()
  },
  async 'own assessment: added, planned for, and removed again'() {
    const { page, context } = await open({ width: 390, height: 844 })
    await visit(page, 'exam')
    await page.click('.own summary')
    await page.fill('.own input[type=text]', 'Lab test')
    await page.fill('.own input[type=date]', '2026-12-30')
    await page.locator('.own input[type=checkbox]').first().check()
    await page.click('.own button[type=submit]')
    await page.waitForSelector('.row:has-text("Lab test")')
    await visit(page, '')
    if (!(await page.locator('main h1').innerText()).includes('Lab test')) throw new Error(await page.locator('main h1').innerText())
    await visit(page, 'exam')
    if (!await page.locator('button:has-text("Remove this assessment")').count()) await page.click('.row-link:has-text("Lab test")')
    await page.click('button:has-text("Remove this assessment")')
    await page.waitForFunction(() => !document.querySelector('main').textContent.includes('Lab test'))
    expectEqual((await database(page)).settings.custom ?? [], [], 'the settings')
    await context.close()
  },
  async 'update: data of Phase 1.1 keeps every answer, and the state before is a recovery copy'() {
    const { page, context, errors } = await open({ width: 390, height: 844 })
    const old = await older(page)
    const now = await database(page)
    expectEqual(sizes(now), [81, 11, 1], 'sizes')
    const same = ({ at, kind, topic, item, correct, given }) => ({ at, kind, topic, item, correct, ...given !== undefined && { given } })
    expectEqual(now.attempts.map(same), old.attempts.map(same), 'the answers')
    expectEqual([now.drafts.map((d) => d.files), now.exams, now.settings], [[...old.drafts].sort((a, b) => (a.id < b.id ? -1 : 1)).map((d) => d.files), old.exams, old.settings], 'code, exams and settings')
    await page.reload()
    await page.waitForSelector('main h1')
    expectEqual(await database(page), now, 'a second start changed something')
    await visit(page, 'settings')
    expectEqual(await page.locator('.copies li').count(), 1, 'recovery copies')
    await picture(page, 'update-copy')
    for (const route of ['', 'skills', 'study', 'review', 'exam', 'topics']) { await visit(page, route); if (await page.locator('main .raw').count()) throw new Error(`${route} failed`) }
    if (errors.length) throw new Error(errors.join())
    await context.close()
  },
  async 'update: when it can not be saved nothing changes, and the next start tries again'() {
    const { page, context } = await open({ width: 390, height: 844 })
    await older(page)
    // Back to the old state, and this time the browser has no space for the copy.
    await context.addInitScript(() => {
      if (sessionStorage.space) return
      const { put } = IDBObjectStore.prototype
      IDBObjectStore.prototype.put = function (value, key) { if (key === 'recovery') throw new DOMException('full', 'QuotaExceededError'); return key === undefined ? put.call(this, value) : put.call(this, value, key) }
    })
    const old = await older(page)
    const now = await database(page)
    expectEqual([now.attempts.map(({ key: _, ...a }) => a), now.learning], [old.attempts, undefined], 'a failed update')
    await visit(page, 'skills')
    await page.waitForSelector('.skill-topic')
    await page.evaluate(() => { sessionStorage.space = 1 })
    await page.reload()
    await page.waitForSelector('main h1')
    if (!(await database(page)).learning) throw new Error('it did not try again')
    await context.close()
  },
  async 'two tabs: an old tab can not write over restored progress, and answers of both are kept'() {
    const { page, context } = await open({ width: 1440, height: 900 })
    const other = await context.newPage()
    // This tab never hears from the others, like a tab that slept. Only the check before it saves can protect the progress.
    await other.addInitScript(() => { delete window.BroadcastChannel })
    await other.clock.install({ time: NOW })
    await other.goto(`${origin}#/t/arrays-2d/question`)
    await other.waitForSelector('.option')
    await visit(page, 't/arrays-2d/question')
    await page.click('.option')
    await other.waitForTimeout(600)
    await other.click('.option')
    await page.waitForTimeout(600)
    expectEqual((await database(page)).attempts.length, 2, 'answers of two tabs')
    await restore(page, 'en')
    const restored = await database(page)
    expectEqual(sizes(restored), [81, 11, 1], 'restored')
    const reloaded = other.waitForEvent('load')
    await other.click('.dock .primary')
    await other.click('.option')
    await reloaded
    await other.waitForSelector('main h1')
    expectEqual(await database(page), restored, 'the old tab changed the restored progress')
    await visit(other, 'settings')
    if (!(await other.textContent('main')).includes('81')) throw new Error('the old tab still shows the old progress')
    await context.close()
  },
  async 'links: every question of quizzes, lessons and guides opens exactly, also after a reload'() {
    const all = topics.flatMap((t) => [...t.lesson.check, ...t.quiz, ...t.guide?.quiz ?? []].map((q) => ({ route: `t/${t.id}/question/${q.id}`, q })))
    const { page, context } = await open({ width: 1440, height: 900 })
    const shown = () => page.evaluate(() => [...document.querySelectorAll('.question .option span')].map((o) => o.textContent).sort())
    const wrong = []
    for (const [i, { route, q }] of all.entries()) {
      await page.evaluate((r) => { location.hash = `#/${r}` }, route)
      const same = async () => JSON.stringify(await shown()) === JSON.stringify([...q.options].sort()) && (await page.textContent('.question h3')).replaceAll('`', '') === q.prompt.replaceAll('`', '')
      for (let n = 0; n < 20 && !await same(); n++) await page.waitForTimeout(10)
      if (!await same()) wrong.push(route)
      if (i % 25) continue
      await page.reload()
      await page.waitForSelector('.question')
      if (!await same()) wrong.push(`${route} after a reload`)
    }
    if (all.length < 100 || wrong.length) throw new Error(`${all.length} questions, wrong: ${wrong.join()}`)
    await context.close()
  },
  async 'links: the recommended guide question g1 is the one that is shown and saved, in both languages'() {
    const g1 = topics.find((t) => t.id === 'collections').guide.quiz[0]
    for (const [lang, width] of [['en', 1440], ['ar', 390]]) {
      const { page, context, errors } = await open({ width, height: 900, lang })
      // The other questions of this concept were answered an hour ago, so g1 is next.
      await older(page, (d) => { d.drafts = []; d.exams = []; d.attempts = ['q4', 'q5'].map((item, i) => ({ id: `x${i}`, at: NOW.getTime() - 3600_000, kind: 'question', topic: 'collections', item, correct: true })); d.settings = { ui: lang } })
      await visit(page, 'skills/choosing-collections')
      const link = await page.locator('.concept-details .primary').getAttribute('href')
      if (!/^#\/t\/collections\/question\/\w+$/.test(link)) throw new Error(`link: ${link}`)
      await visit(page, 't/collections/question/g1')
      for (let n = 0; n < 2; n++) {
        await page.waitForSelector('.question')
        if (!(await page.textContent('.question h3')).startsWith(g1.prompt.replaceAll('`', '').slice(0, 40))) throw new Error(`another question: ${await page.textContent('.question h3')}`)
        if (!n) await page.reload()
      }
      await picture(page, `question-g1-${lang}`)
      await page.click('.option')
      await page.waitForSelector('.option.right')
      const last = (await database(page)).attempts.at(-1)
      if (last.item !== 'g1' || last.topic !== 'collections') throw new Error(JSON.stringify(last))
      await page.click('.dock .primary')
      await page.waitForFunction(() => location.hash === '#/t/collections/guide/quiz')
      // What the skills page names is what opens, and it trains this concept.
      await visit(page, 'skills/choosing-collections')
      const next = (await page.locator('.concept-details .primary').getAttribute('href')).split('/').at(-1)
      await page.click('.concept-details .primary')
      await page.waitForSelector('.question')
      const wanted = topics.find((t) => t.id === 'collections')
      const q = [...wanted.quiz, ...wanted.lesson.check, ...wanted.guide.quiz].find((x) => x.id === next)
      expectEqual((await page.locator('.option span').allInnerTexts()).sort(), [...q.options].sort(), `question ${next}`)
      if (errors.length) throw new Error(errors.join())
      await context.close()
    }
  },
  async 'links: everything on Today opens the exercise it names, and quizzes still mix'() {
    const { page, context } = await open({ width: 1440, height: 900, full: true })
    await visit(page, '')
    const links = await page.locator('main a[href*="/question/"], main a[href*="/trace/"], main a[href*="/bug/"], main a[href*="/problem/"]').evaluateAll((all) => all.map((a) => a.getAttribute('href')))
    if (!links.length) throw new Error('no exercise is recommended')
    for (const link of new Set(links)) {
      const [, , topic, kind, item] = link.split('/')
      const t = topics.find((x) => x.id === topic)
      await visit(page, link.slice(2))
      const text = await page.textContent('main')
      const e = [...t.quiz, ...t.lesson.check, ...t.guide?.quiz ?? [], ...t.traces, ...t.bugs, ...t.problems].find((x) => x.id === item)
      if (!text.includes((kind === 'question' ? e.options[0] : e.title))) throw new Error(`${link} shows something else`)
    }
    const firsts = new Set()
    for (let i = 0; i < 12; i++) {
      await visit(page, 'topics')
      await visit(page, 't/polymorphism/question')
      if (!/^1 of \d+$/.test(await page.textContent('.quiz-head p'))) throw new Error('not a quiz')
      firsts.add((await page.locator('.option span').allInnerTexts()).sort().join())
    }
    if (firsts.size < 2) throw new Error('the quiz always starts with the same question')
    await context.close()
  },
  async 'links: an exercise that does not exist says so'() {
    for (const [lang, words] of [['en', 'This exercise does not exist'], ['ar', 'هذا التمرين غير موجود']]) {
      const { page, context, errors } = await open({ width: 390, height: 844, lang })
      await older(page, (d) => { d.settings = { ui: lang } })
      for (const route of ['t/arrays-2d/question/zz', 't/arrays-2d/trace/q1', 't/collections/problem/p99', 't/arrays-2d/question/__proto__']) {
        await visit(page, route)
        if (await page.textContent('main h1') !== words) throw new Error(route)
        const found = await page.evaluate(inspect)
        if (found.length) throw new Error(found.join())
      }
      for (const [route, there] of [['t/arrays-2d/trace', '.topic'], ['t/gone/question/q1', 'main h1'], ['review/arrays-2d/question/zz', '.dock'], ['review/arrays-2d/question/q1', '.question']]) { await visit(page, route); await page.waitForSelector(there) }
      if (errors.length) throw new Error(errors.join())
      await context.close()
    }
  },
  async 'exam: full marks stay, and a solution that was open before is not independent'() {
    const tests = JSON.parse(await readFile(path.join(import.meta.dirname, '../content/recorded/arrays-2d.json'), 'utf8')).p1.tests
    for (const [name, lang, ago, help] of [['same day', 'en', 3600_000, true], ['just before midnight', 'ar', 7.2 * 3600_000 + 9 * 60_000, true], ['a week ago', 'en', 7 * 86_400_000, false]]) {
      const { page, context } = await open({ width: 1440, height: 900, lang, before: fakeJava(`(frame, name) => { send({ type: 'output', stream: 1, text: (${JSON.stringify(tests)})[+name.slice(4) - 1] }); return 'ok\\u0001\\u0001\\u0001' }`) })
      const problem = topics.find((t) => t.id === 'arrays-2d').problems[0]
      await older(page, (d) => {
        const now = NOW.getTime()
        d.settings = { ui: lang }
        d.attempts = []
        d.drafts = [{ id: 'arrays-2d/p1', files: problem.starter, hints: 0, tried: [], seen: now - ago, looked: now - ago }]
        d.exams = [{ id: 'quiz-1-7', preset: 'quiz-1', startedAt: now - 1200_000, finishedAt: now - 60_000, minutes: 20, items: [{ kind: 'problem', topic: 'arrays-2d', item: 'p1', points: 4, files: problem.solution }] }]
      })
      await visit(page, 'exam/quiz-1-7')
      await page.waitForFunction(() => document.querySelector('main h1')?.textContent.includes('100%'), undefined, { timeout: 20_000 })
      const { attempts, exams } = await database(page)
      if (exams[0].items[0].score !== 4 || !attempts[0].correct) throw new Error(`${name}: marks ${JSON.stringify(exams[0].items[0])}`)
      const note = await page.locator('main', { hasText: lang === 'ar' ? 'درجتك تبقى كما هي' : 'Your points stay' }).count() > 0
      if (note !== help) throw new Error(`${name}: note ${note}`)
      if (help) await picture(page, `exam-helped-${lang}`)
      await visit(page, 't/arrays-2d')
      await page.click('.topic-mastery > summary')
      const alone = await page.locator('.numbers > div').nth(2).innerText()
      if (!alone.includes(help ? '0%' : '20%')) throw new Error(`${name}: ${alone}`)
      await context.close()
    }
  },
  async 'exam: a solution opened an hour before the end counts, also when Java comes back 4 days later'() {
    const { page, context } = await openExam('en')
    await showSolution(page)
    await page.clock.fastForward(3600_000)
    await submitWithoutJava(page)
    await visit(page, '')
    await page.reload()
    await page.clock.fastForward(4 * 86_400_000)
    await expectGraded(page, { lang: 'en', at: NOW.getTime() + 3600_000, independent: '0%', note: true })
    await context.close()
  },
  async 'exam: a solution opened after the end changes nothing, also when Java comes back later'() {
    const { page, context } = await openExam('ar')
    await page.clock.fastForward(3600_000)
    await submitWithoutJava(page)
    await page.clock.fastForward(600_000)
    await showSolution(page)
    await page.reload()
    await expectGraded(page, { lang: 'ar', at: NOW.getTime() + 3600_000, independent: '20%', note: false })
    await context.close()
  },
  async 'exam: two tabs that grade at the same time save one answer'() {
    const { page, context, java } = await openExam('en')
    await page.clock.fastForward(3600_000)
    await submitWithoutJava(page)
    const other = await context.newPage()
    other.setDefaultTimeout(8000)
    await java(0)(other)
    await other.goto(origin)
    await other.waitForSelector('main h1')
    await visit(page, '')
    await page.reload()
    await page.waitForSelector('main h1')
    const both = [page, other]
    await Promise.all(both.map((p) => p.evaluate(() => { location.hash = '#/exam/quiz-1-7' })))
    await Promise.all(both.map((p) => p.waitForFunction(() => document.querySelector('main h1')?.textContent.includes('100%'), undefined, { timeout: 20_000 })))
    await page.waitForTimeout(500)
    const { attempts, exams } = await database(page)
    const found = JSON.stringify([attempts.length, Math.round((attempts[0].at - NOW.getTime()) / 60_000), exams[0].items[0].score])
    if (found !== '[1,60,4]') throw new Error(`answers, minutes and grade: ${found}`)
    await context.close()
  },
  async 'two tabs: one that opens while the other imports shows and exports only the imported progress'() {
    const { page, context } = await open({ width: 1440, height: 900, full: true })
    expectEqual(sizes(await database(page)), [81, 11, 1], 'before')
    await choose(page, fewer)
    const { other, again } = await openDuring(page, () => page.click('.preview .primary'), { channel: true })
    await page.waitForSelector('.backup [role=status]')
    const loaded = await again()
    const imported = await database(page)
    expectEqual(sizes(imported), [5, 2, 0], 'imported')
    expectFile(await exported(other), imported, 'export of the tab that was opening')
    expectEqual(loaded, true, 'it loads again')
    // Back to the first progress with the recovery copy, while a third tab opens.
    await other.close()
    await page.click('.copies button')
    const third = await openDuring(page, () => page.click('.preview .primary'), { channel: true })
    await page.waitForSelector('.backup [role=status]')
    await third.again()
    const restored = await database(page)
    expectEqual(sizes(restored), [81, 11, 1], 'restored')
    expectFile(await exported(third.other), restored, 'export after the recovery')
    await third.other.reload()
    expectFile(await exported(third.other), restored, 'export after a reload')
    expectFile(await exported(page), restored, 'export of the first tab')
    await context.close()
  },
  async 'two tabs: without messages between them, the old one still exports nothing old'() {
    const { page, context } = await open({ width: 1440, height: 900, full: true })
    await choose(page, fewer)
    const { other, again } = await openDuring(page, () => page.click('.preview .primary'), { channel: false })
    await page.waitForSelector('.backup [role=status]')
    const imported = await database(page)
    const files = []
    other.on('download', (d) => files.push(d))
    await other.getByRole('button', { name: 'Export progress' }).click()
    const loaded = await again()
    for (const f of files) expectFile(await readFile(await f.path()), imported, 'export of the tab that heard nothing')
    expectEqual([loaded, files.length], [true, 0], 'it loads again and gives no file')
    await other.waitForSelector('.backup')
    expectFile(await exported(other), imported, 'export after it loaded again')
    expectEqual(await database(page), imported, 'saved')
    await context.close()
  },
  async 'restore: a grade that comes after an import does not touch what was imported'() {
    for (const lang of ['en', 'ar']) {
      const { page, context, errors } = await openExam(lang, heldJava())
      await page.clock.fastForward(3600_000)
      const file = await exported(page)
      await visit(page, 'exam/quiz-1-7')
      await page.click('.cm-content')
      await page.keyboard.press('Control+Home')
      await page.keyboard.type('// my own code\n')
      await finishExam(page)
      await isHeld(page)
      const submitted = await database(page)
      if (brief(submitted) !== '{"finished":[true],"scores":[null],"answers":0,"mine":[true,false]}') throw new Error(`submitted: ${brief(submitted)}`)
      await importFile(page, file)
      const restored = await database(page)
      if (brief(restored) !== '{"finished":[false],"scores":[null],"answers":0,"mine":[false,false]}') throw new Error(`restored: ${brief(restored)}`)
      await letGo(page)
      await expectSame(page, restored, 'after the old grade')
      await page.reload()
      await page.waitForSelector('main h1')
      await expectSame(page, restored, 'after a reload')
      // The way back: the recovery copy has the submitted exam, and a new grading works.
      await visit(page, 'settings')
      await page.click('.copies button')
      await page.click('.preview .primary')
      await page.waitForSelector('.backup [role=status]')
      await visit(page, 'exam/quiz-1-7')
      await isHeld(page)
      await letGo(page)
      await page.waitForFunction(() => document.querySelector('main h1')?.textContent.includes('100%'))
      const graded = await database(page)
      if (brief(graded) !== '{"finished":[true],"scores":[4],"answers":1,"mine":[true,false]}') throw new Error(`graded again: ${brief(graded)}`)
      expectEqual([graded.attempts[0].at, errors], [submitted.exams[0].finishedAt, []], 'time and errors')
      await context.close()
    }
  },
  async 'restore: two tabs that grade while one of them imports'() {
    const { page, context } = await openExam('en', heldJava())
    await page.clock.fastForward(3600_000)
    const file = await exported(page)
    await finishExam(page)
    await isHeld(page)
    // This tab never hears from the first one.
    const other = await context.newPage()
    other.setDefaultTimeout(8000)
    await other.addInitScript(() => { delete window.BroadcastChannel })
    await other.clock.install({ time: NOW.getTime() + 3700_000 })
    await heldJava()(other)
    await other.goto(`${origin}#/exam/quiz-1-7`)
    await isHeld(other)
    await importFile(page, file)
    const restored = await database(page)
    const reloaded = other.waitForEvent('load')
    await letGo(other).catch(() => { /* The page may load again before the last question. */ })
    await reloaded
    await letGo(page)
    await expectSame(page, restored, 'after both grades')
    await other.waitForSelector('.exam-bar')
    await expectSame(other, restored, 'after the other tab loaded again')
    await context.close()
  },
  async 'restore: a practice run that ends after an import is not an answer of the imported progress'() {
    const { page, context } = await openExam('en', heldJava())
    const file = await exported(page)
    await visit(page, 't/arrays-2d/problem/p1')
    await page.waitForSelector('.cm-content')
    await page.click('.actions .primary')
    await isHeld(page)
    await importFile(page, file)
    const restored = await database(page)
    await letGo(page)
    await expectSame(page, restored, 'after the old run')
    // The same run without an import still counts when the student has left the page.
    await visit(page, 't/arrays-2d/problem/p1')
    await page.evaluate(() => { const java = document.querySelector('iframe[title=Java]').contentWindow; java.free = false; java.held = undefined; java.answered = 0 })
    await page.click('.actions .primary')
    await isHeld(page)
    await visit(page, 'settings')
    await letGo(page)
    expectEqual((await database(page)).attempts.map((a) => a.item), ['p1'], 'a run without an import')
    await context.close()
  },
  async 'exam: when the time ends while the app is closed, only help from before that end counts'() {
    const { page, context } = await openExam('en')
    await page.clock.fastForward(3 * 3600_000)
    await showSolution(page)
    await page.clock.fastForward(4 * 86_400_000)
    await visit(page, 'exam/quiz-1-7')
    await page.clock.fastForward(1000)
    await loseJava(page)
    await page.reload()
    await expectGraded(page, { lang: 'en', at: NOW.getTime() + 4200_000, independent: '20%', note: false })
    await context.close()
  },
  async 'topic: everything right twice is mastered without any later topic, and nothing contradicts it'() {
    for (const [lang, id] of [['en', 'class-design-2'], ['ar', 'inheritance-2']]) {
      const { page, context } = await open({ width: 390, height: 844, lang })
      const t = topics.find((x) => x.id === id)
      await older(page, (d) => {
        d.settings = { ui: lang }; d.drafts = []; d.exams = []
        const kinds = [...[...t.lesson.check, ...t.quiz].map((q) => ['question', q.id]), ...t.traces.map((x) => ['trace', x.id]), ...t.bugs.map((x) => ['bug', x.id]), ...t.problems.map((x) => ['problem', x.id]), ['lesson', 'lesson']]
        d.attempts = [7, 1].flatMap((ago) => kinds.map(([kind, item], i) => ({ id: `${ago}-${i}`, at: NOW.getTime() - ago * 86_400_000 + i * 1000, kind, topic: id, item, correct: true, ...(kind === 'problem' && { hints: 0 }) })))
      })
      await visit(page, `t/${id}`)
      const summary = await page.innerText('.topic-mastery > summary')
      if (!summary.includes('100%') || !summary.includes(lang === 'ar' ? 'متقن' : 'Mastered') || /Missing|ينقص/.test(summary)) throw new Error(summary)
      await page.click('.topic-mastery > summary')
      if (await page.locator('.conditions li:not(.met)').count()) throw new Error(await page.innerText('.conditions'))
      const found = await page.evaluate(inspect)
      if (found.length) throw new Error(found.join())
      await picture(page, `topic-mastered-${lang}`)
      await context.close()
    }
  },
  async 'concept: one exercise is not called mastered, and the page says whose limit that is'() {
    for (const [lang, words] of [['en', ['Right, but few exercises', 'it says nothing about you']], ['ar', ['صحيح، والتمارين قليلة', 'ولا يقول شيئًا عنك']]]) {
      const { page, context } = await open({ width: 390, height: 844, lang })
      await older(page, (d) => { d.settings = { ui: lang }; d.drafts = []; d.exams = []; d.attempts = [6, 1].map((ago) => ({ id: `${ago}`, at: NOW.getTime() - ago * 86_400_000, kind: 'question', topic: 'cs101-review', item: 'q6', correct: true })) })
      await visit(page, 'skills/array-references')
      const text = await page.innerText('.concepts > .open')
      for (const w of words) if (!text.includes(w)) throw new Error(text)
      const label = await page.locator('.concepts > .open .meter').getAttribute('aria-label')
      if (/^(Mastery|الإتقان)/.test(label)) throw new Error(label)
      const found = await page.evaluate(inspect)
      if (found.length) throw new Error(found.join())
      await picture(page, `concept-limited-${lang}`)
      await context.close()
    }
  },
  async 'export and import: a used app comes back with everything'() {
    const { page, context } = await open({ width: 1440, height: 900, full: true })
    await startSession(page, 15)
    for (let i = 0; i < 8 && !await page.locator('main .option').count(); i++) await page.click('.session-bar button:first-of-type')
    if (await page.locator('main .option').count()) await page.click('main .option')
    await page.click('.session-bar button:last-of-type')
    await visit(page, 'settings')
    const before = await database(page)
    const [file] = await Promise.all([page.waitForEvent('download'), page.click('button:has-text("Export progress")')])
    const text = await readFile(await file.path(), 'utf8')
    const { page: fresh, context: second } = await open({ width: 390, height: 844, lang: 'ar' })
    await visit(fresh, 'settings')
    await fresh.setInputFiles('input[type=file]', { name: 'progress.json', mimeType: 'application/json', buffer: Buffer.from(text) })
    await fresh.click('.preview .primary')
    await fresh.waitForSelector('main [role=status]')
    const after = await database(fresh)
    const plain = (all) => all.map(({ key: _, ...a }) => a)
    expectEqual([plain(after.attempts), after.drafts, after.exams, after.learning.sessions], [plain(before.attempts), before.drafts, before.exams, before.learning.sessions], 'after the import')
    await context.close()
    await second.close()
  },
  async 'works offline after the first visit'() {
    const { page, context } = await open({ width: 390, height: 844, worker: true, clock: false })
    await page.evaluate(() => navigator.serviceWorker.ready)
    await page.waitForTimeout(500)
    await context.setOffline(true)
    await page.reload()
    await page.waitForSelector('main h1')
    await visit(page, 't/polymorphism/lesson')
    await page.waitForSelector('.lines')
    await visit(page, 't/arrays-2d/problem/p1')
    await page.click('.actions .primary')
    await page.waitForSelector('.cm-content')
    await visit(page, 'skills')
    await page.waitForSelector('.skill-topic')
    await startSession(page)
    await context.close()
  },
  async 'only the app itself is loaded before Java is needed'() {
    const { page, context } = await open({ width: 1440, height: 900, full: true })
    const others = new Set()
    page.on('request', (r) => { const u = new URL(r.url()); if (/^http/.test(u.protocol) && u.origin + '/' !== origin) others.add(u.origin) })
    for (const route of ['', 'topics', 't/arrays-2d', 't/arrays-2d/lesson', 't/arrays-2d/question', 'review', 'exam', 'skills', 'study', 'project', 'settings']) await visit(page, route)
    if (others.size) throw new Error([...others].join())
    await context.close()
  },
  async 'panes: arrow keys, double click, and the size is remembered'() {
    const { page, context } = await open({ width: 1440, height: 900, clock: false })
    await visit(page, 't/arrays-2d/problem/p1')
    const width = () => page.locator('.pane.task').evaluate((e) => Math.round(e.getBoundingClientRect().width))
    const start = await width()
    await page.focus('.splitter')
    for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight')
    const wider = await width()
    if (wider <= start) throw new Error(`${start} -> ${wider}`)
    await page.waitForTimeout(700)
    await page.reload()
    await page.waitForSelector('.splitter')
    if (Math.abs(await width() - wider) > 2) throw new Error('size was forgotten')
    await page.locator('.splitter').first().dblclick()
    if (Math.abs(await width() - start) > 2) throw new Error('double click did not reset')
    await context.close()
  },
  async 'panes: dragging follows the pointer in right-to-left text'() {
    const { page, context } = await open({ width: 1440, height: 900, lang: 'ar', clock: false })
    await visit(page, 't/arrays-2d/problem/p1')
    const width = () => page.locator('.pane.task').evaluate((e) => e.getBoundingClientRect().width)
    const start = await width()
    const line = await page.locator('.splitter').first().boundingBox()
    await page.mouse.move(line.x + 4, 400)
    await page.mouse.down()
    await page.mouse.move(line.x - 96, 400, { steps: 5 })
    await page.mouse.up()
    if (Math.abs(await width() - start - 100) > 6) throw new Error(`${start} -> ${await width()}`)
    await context.close()
  },
}
if (process.env.JAVA !== '0') {
  uses['Java: Ctrl+Enter runs the tests of a real solution, and nothing is sent anywhere'] = async () => {
    const { page, context } = await open({ width: 1440, height: 900, clock: false })
    const sent = []
    page.on('request', (r) => { if (r.method() !== 'GET' && r.method() !== 'HEAD') sent.push(`${r.method()} ${r.url()}`) })
    await visit(page, 't/arrays-2d/problem/p1')
    await page.waitForSelector('.cm-content')
    await page.click('.cm-content')
    await page.keyboard.press('Control+a')
    await page.keyboard.insertText('public class Main {\n    static int total(int[][] t) {\n        int sum = 0;\n        for (int[] row : t) for (int v : row) sum += v;\n        return sum;\n    }\n\n    public static void main(String[] args) {\n        System.out.println(total(new int[][] {{1, 2}, {3}}));\n    }\n}\n')
    await page.keyboard.press('Control+Enter')
    await page.waitForSelector('.tests', { timeout: 90_000 })
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'java-tests.png') })
    const failed = await page.locator('.tests .fail').count()
    if (failed || !await page.locator('.tests .pass').count()) throw new Error(`${failed} tests failed`)
    if (sent.length) throw new Error(sent.join())
    await context.close()
  }
  uses['Java: a loop that never ends is a result of the code and counts'] = async () => {
    const { page, context } = await open({ width: 1440, height: 900, clock: false })
    await visit(page, 't/arrays-2d/problem/p1')
    await page.waitForSelector('.cm-content')
    await page.click('.cm-content')
    await page.keyboard.press('Control+a')
    await page.keyboard.insertText('public class Main {\n    static int total(int[][] t) {\n        int n = 0;\n        while (n < 5) {\n        }\n        return n;\n    }\n\n    public static void main(String[] args) {\n    }\n}\n')
    await page.keyboard.press('Control+Enter')
    await page.waitForSelector('.tests .fail:has-text("The program never ended")', { timeout: 120_000 })
    expectEqual((await database(page)).attempts.map((a) => a.correct), [false], 'attempts')
    await context.close()
  }
}

if (process.env.JAVA !== '0') {
  /** Right answers for arrays-2d, but four also use null: an array that was never made, a field, a private method and a throw. Java ends them. The last one stays right. */
  const answers = topics.find((t) => t.id === 'arrays-2d').problems.slice(0, 5).map(({ id, solution }, i) => {
    const code = solution['Main.java']
    const line = ['new Team().add("Sara");', 'Team none = null; none.size = 1L;', 'Team none = null; none.hidden();', 'RuntimeException none = null; if (true) throw none;', ''][i]
    return { item: id, points: 4, wrong: line !== '', files: { 'Main.java': code.replace(/( *static \w.*\) \{)\n/, `    static class Team {\n        String[] members;\n        int count;\n        long size;\n\n        void add(String name) {\n            members[count++] = name;\n        }\n\n        private int hidden() {\n            return 1;\n        }\n    }\n\n$1\n        ${line}\n`) } }
  })
  const wrote = answers.map((a) => !a.wrong)
  const typeCode = async (page, text) => {
    await page.waitForSelector('.cm-content')
    await page.click('.cm-content')
    await page.keyboard.press('Control+a')
    await page.keyboard.insertText(text)
    await page.keyboard.press('Control+Enter')
  }
  const examOf = (startedAt) => ({ id: 'quiz-1-7', preset: 'quiz-1', startedAt, minutes: 20, items: answers.map(({ item, points, files }) => ({ kind: 'problem', topic: 'arrays-2d', item, points, files })) })
  const graded = async (page, what) => {
    await page.waitForFunction(() => /\d+%/.test(document.querySelector('main h1')?.textContent), undefined, { timeout: 120_000 })
    await page.waitForFunction(() => !document.querySelector('main [role=status]')?.textContent.trim(), undefined, { timeout: 120_000 })
    const { attempts, exams } = await database(page)
    expectEqual(exams[0].items.map((i) => i.score), answers.map((a) => (a.wrong ? 0 : a.points)), `${what}: points`)
    expectEqual(attempts.map((a) => [a.item, a.correct]).sort(), answers.map((a, i) => [a.item, wrote[i]]), `${what}: one answer for each`)
  }
  uses['Java: a use of null in practice is one wrong answer, and right code stays right'] = async () => {
    const { page, context } = await open({ width: 1440, height: 900, clock: false })
    for (const [i, { item, files, wrong }] of answers.entries()) {
      await visit(page, `t/arrays-2d/problem/${item}`)
      await typeCode(page, files['Main.java'])
      await page.waitForSelector(wrong ? '.tests .fail:has-text("NullPointerException")' : '.tests .pass', { timeout: 90_000 })
      if (await page.locator(wrong ? '.tests .pass' : '.tests .fail').count()) throw new Error(`${item}: some tests are wrong`)
      expectEqual((await database(page)).attempts.map((a) => a.correct), wrote.slice(0, i + 1), `${item}: answers`)
    }
    await picture(page, 'java-null-practice')
    await context.close()
  }
  uses['Java: a use of null in a study session is one wrong answer of that session'] = async () => {
    const { page, context } = await open({ width: 1440, height: 900, clock: false })
    await older(page, (d) => { d.settings = { ui: 'en' }; d.attempts = []; d.drafts = []; d.exams = [] })
    await startSession(page, 15)
    await page.waitForTimeout(300)
    await page.evaluate((steps) => new Promise((resolve) => {
      const opening = indexedDB.open('cs102')
      opening.onsuccess = () => {
        const store = opening.result.transaction('settings', 'readwrite').objectStore('settings')
        store.get('learning').onsuccess = ({ target: { result } }) => {
          result.sessions.at(-1).steps = steps
          store.put(result, 'learning').onsuccess = () => { opening.result.close(); resolve() }
        }
      }
    }), answers.slice(0, 2).map(({ item }) => ({ kind: 'problem', topic: 'arrays-2d', item, minutes: 5, role: 'practice' })))
    await page.reload()
    await page.waitForSelector('.session-bar')
    await typeCode(page, answers[0].files['Main.java'])
    await page.waitForSelector('.tests .fail:has-text("NullPointerException")', { timeout: 90_000 })
    const { attempts, learning } = await database(page)
    expectEqual(attempts.map((a) => [a.item, a.correct, a.session === learning.sessions.at(-1).id]), [[answers[0].item, false, true]], 'answers')
    await context.close()
  }
  uses['Java: uses of null in an exam get no points, right code does, at once and when Java comes later'] = async () => {
    for (const late of [false, true]) {
      const { page, context } = await open({ width: 1440, height: 900, clock: false })
      await older(page, (d) => { d.settings = { ui: 'en' }; d.attempts = []; d.drafts = []; d.exams = [examOf(Date.now() - 60_000)] })
      if (late) await page.route('https://cjrtnc.leaningtech.com/**', (route) => route.abort())
      await visit(page, 'exam/quiz-1-7')
      for (let i = 1; i < answers.length; i++) await page.click('text=Next question')
      await finishExam(page)
      if (late) {
        await page.waitForSelector('[role=alert]', { timeout: 60_000 })
        const { attempts, exams } = await database(page)
        expectEqual([attempts, exams[0].items.map((i) => i.score)], [[], answers.map(() => undefined)], 'without Java')
        await page.unroute('https://cjrtnc.leaningtech.com/**')
        await visit(page, '')
        await page.reload()
        await visit(page, 'exam/quiz-1-7')
      }
      await graded(page, late ? 'later' : 'at once')
      await page.reload()
      await graded(page, 'after a reload')
      await picture(page, `java-null-exam-${late ? 'late' : 'now'}`)
      await context.close()
    }
  }
}

Object.assign(uses, visualizerUses({ open, visit, inspect, database, expectEqual, picture, origin }))

const { ONLY } = process.env
const [part, parts] = (process.env.PART ?? '1/1').split('/').map(Number)
const jobs = [
  ...ONLY ? [] : SIZES.flatMap((size) => [() => layout(size, 'en', 'dark', false), () => layout(size, 'ar', 'light', true), () => layout(size, 'en', 'light', true), () => layout(size, 'ar', 'dark', false), () => layout(size, 'ar', 'dark', true), () => layout(size, 'en', 'light', false)]),
  ...Object.entries(uses).filter(([name]) => !ONLY || name.includes(ONLY)).map(([name, run]) => () => run().then(() => check(name, true), (e) => check(name, false, String(e.message).split('\n').slice(0, 3).join(' ')))),
].filter((_, i) => i % parts === part - 1).reverse()
await Promise.all(Array.from({ length: parts > 1 ? 2 : 4 }, async () => { while (jobs.length) await jobs.pop()() }))
await browser.close()
server.close()
const failed = results.filter((ok) => !ok).length
console.log(`\n${results.length} checks, ${failed} failed`)
process.exit(failed ? 1 : 0)
