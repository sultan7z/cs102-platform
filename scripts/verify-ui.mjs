/**
 * Opens the built app in Chromium and checks every screen: 8 sizes, both languages, both themes, empty and with progress.
 * Then it uses the app: keyboard, exam after a reload, import, themes, offline, and Java in the code workspace.
 * Needs Playwright (npm root -g). ONLY=<text> runs only the uses with this text in their name. JAVA=0 skips the part that downloads CheerpJ. SHOTS=<dir> saves pictures.
 */
import { createServer } from 'node:http'
import { mkdir, readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import path from 'node:path'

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

async function open({ width, height, lang = 'en', theme = 'dark', full = false, worker = false, clock = true }) {
  const phone = width < 700
  const context = await browser.newContext({ viewport: { width, height }, isMobile: phone, hasTouch: phone, colorScheme: theme, locale: lang === 'ar' ? 'ar-SA' : 'en-US', serviceWorkers: worker ? 'allow' : 'block' })
  const page = await context.newPage()
  page.setDefaultTimeout(8000)
  const errors = []
  // With blocked service workers the registration is empty. That happens only in this test.
  page.on('pageerror', (e) => { if (!/reading 'waiting'/.test(e.message)) errors.push(e.message) })
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
  if (clock) await page.clock.install({ time: NOW })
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
const visit = async (page, route) => { await page.evaluate((r) => { location.hash = `#/${r}` }, route); await page.waitForTimeout(120) }

const SIZES = [[375, 812], [390, 844], [430, 932], [768, 1024], [1366, 768], [1440, 900], [1920, 1080], [2560, 1440]]
const SCREENS = {
  today: '', path: 'topics', topic: 't/polymorphism', lesson: 't/arrays-2d/lesson/2', quiz: 't/arrays-2d/question', trace: 't/inheritance-1/trace/t1', bug: 't/class-design-1/bug/b1',
  workspace: 't/arrays-2d/problem/p1', guide: 't/collections/guide', mistakes: 'review', review: 'review/today', exams: 'exam', report: 'exam/quiz-1-1798268400000', project: 'project', diagrams: 'diagrams', settings: 'settings',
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
    if (box.right > innerWidth + 1 || box.left < -1) { if (!el.closest('.lines, .editor, .file-tabs, .skip') && !el.matches('.skip')) problems.push(`outside the screen: ${label}`) }
  }
  return problems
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
  async 'a damaged backup changes nothing'() {
    const { page, context } = await open({ width: 390, height: 844, full: true })
    await page.setInputFiles('input[type=file]', { name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{"format":"cs102-progress","version":1,"attempts":[{}]}') })
    await page.click('.notice .primary')
    await page.waitForSelector('text=nothing was changed')
    await page.waitForSelector('text=81 answers')
    await context.close()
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
    await context.close()
  },
  async 'only the app itself is loaded before Java is needed'() {
    const { page, context } = await open({ width: 1440, height: 900, full: true })
    const others = new Set()
    page.on('request', (r) => { const u = new URL(r.url()); if (/^http/.test(u.protocol) && u.origin + '/' !== origin) others.add(u.origin) })
    for (const route of ['', 'topics', 't/arrays-2d', 't/arrays-2d/lesson', 't/arrays-2d/question', 'review', 'exam', 'project', 'settings']) await visit(page, route)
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
}

const { ONLY } = process.env
const jobs = [
  ...ONLY ? [] : SIZES.flatMap((size) => [() => layout(size, 'en', 'dark', false), () => layout(size, 'ar', 'light', true), () => layout(size, 'en', 'light', true), () => layout(size, 'ar', 'dark', false)]),
  ...Object.entries(uses).filter(([name]) => !ONLY || name.includes(ONLY)).map(([name, run]) => () => run().then(() => check(name, true), (e) => check(name, false, String(e.message).split('\n').slice(0, 3).join(' ')))),
].reverse()
await Promise.all(Array.from({ length: 4 }, async () => { while (jobs.length) await jobs.pop()() }))
await browser.close()
server.close()
const failed = results.filter((ok) => !ok).length
console.log(`\n${results.length} checks, ${failed} failed`)
process.exit(failed ? 1 : 0)
