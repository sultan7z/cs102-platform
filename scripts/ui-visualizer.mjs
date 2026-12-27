/**
 * Browser checks of the visualizer. `scripts/verify-ui.mjs` runs them together with all others; ONLY=visualizer runs only these.
 * `open`, `visit`, `inspect`, `database` and `expectEqual` come from there.
 */
import { readdirSync } from 'node:fs'
import path from 'node:path'

const examples = readdirSync(path.join(import.meta.dirname, '../content/visualizer/examples')).map((f) => f.slice(0, -3))
const SIZES = [[320, 640], [375, 812], [390, 844], [844, 390], [430, 932], [768, 1024], [1024, 768], [1366, 768], [1440, 900], [1920, 1080], [2560, 1440]]
const TABS = ['code', 'stack', 'heap', 'console', 'why']

/** What must be true for every picture of the memory, whatever its size. */
const look = () => {
  const problems = []
  const wide = document.querySelector('.viz.wide')
  const box = (el) => el.getBoundingClientRect()
  for (const slot of document.querySelectorAll('.slot')) {
    const name = box(slot.querySelector('.name')), value = box(slot.querySelector('.value')), all = box(slot)
    // A long value stands on the line below its name. That is no overlap.
    if (name.right > value.left + 1 && name.bottom > value.top + 1) problems.push(`the name covers the value: ${slot.innerText}`)
    if (value.right > all.right + 1 || value.bottom > all.bottom + 1 || name.bottom > all.bottom + 1) problems.push(`text leaves its row: ${slot.innerText}`)
    for (const part of slot.querySelectorAll('.name, .value')) if (part.scrollWidth > part.clientWidth + 1) problems.push(`${part.className} cut off: ${slot.innerText}`)
  }
  for (const el of document.querySelectorAll('.inspector h4, .inspector dd')) if (el.scrollWidth > el.clientWidth + 1) problems.push(`text leaves the details: ${el.innerText}`)
  for (const title of document.querySelectorAll('.object .title')) if (title.scrollWidth > title.clientWidth + 1) problems.push(`title cut off: ${title.innerText}`)
  const cards = [...document.querySelectorAll('.frame, .object, .class-area')].map((el) => [el, box(el)])
  cards.forEach(([a, p], i) => cards.slice(i + 1).forEach(([b, q]) => { if (p.left < q.right - 1 && q.left < p.right - 1 && p.top < q.bottom - 1 && q.top < p.bottom - 1) problems.push(`two cards overlap: ${a.innerText.slice(0, 20)} and ${b.innerText.slice(0, 20)}`) }))
  const objects = new Map([...document.querySelectorAll('[data-object]')].map((el) => [el.dataset.object, box(el)]))
  for (const port of document.querySelectorAll('[data-port]')) if (!objects.size ? wide : wide && !objects.has(port.dataset.to)) problems.push(`no object for ${port.dataset.port}`)
  if (wide) {
    const wires = [...document.querySelectorAll('.wires g')]
    const ports = [...document.querySelectorAll('[data-port]')]
    if (wires.length !== ports.length) problems.push(`${wires.length} arrows for ${ports.length} references`)
    // The order of both lists is the same, so each arrow can be compared with its reference.
    wires.forEach((g, i) => {
      const line = g.querySelector('.wire'), start = line.getPointAtLength(0), end = box(g.querySelector('.head')), area = box(document.querySelector('.wires'))
      const from = box(ports[i]), to = objects.get(ports[i].dataset.to)
      if (Math.hypot(start.x + area.left - (from.left + from.right) / 2, start.y + area.top - (from.top + from.bottom) / 2) > 2) problems.push(`the arrow of ${ports[i].dataset.port} starts elsewhere`)
      const touches = (Math.abs(end.right - to.left) < 3 || Math.abs(end.left - to.right) < 3) && end.top >= to.top - 2 && end.bottom <= to.bottom + 2
      if (!touches) problems.push(`the arrow of ${ports[i].dataset.port} does not reach ${ports[i].dataset.to}`)
    })
    if (!/model|نموذج/.test(document.querySelector('.model')?.textContent ?? '')) problems.push('the note about the model is missing')
    if (document.documentElement.scrollHeight > innerHeight + 1) problems.push('the page scrolls on a large screen')
  }
  const dock = box(document.querySelector('.viz-dock'))
  for (const el of document.querySelectorAll('.viz-dock button, .viz-dock a, .viz-dock select, .viz-dock input')) {
    const b = box(el)
    if (b.left < -1 || b.right > innerWidth + 1 || b.bottom > innerHeight + 1 || b.top < dock.top - 1) problems.push(`a control is outside: ${el.getAttribute('aria-label')}`)
    if (innerWidth < 1024 && !el.matches('input') && Math.min(b.width, b.height) < 38) problems.push(`a control is too small to touch: ${el.getAttribute('aria-label')}`)
  }
  for (const el of document.querySelectorAll('.lines, .slot, .cells, .wires')) if (getComputedStyle(el).direction !== 'ltr') problems.push(`${el.className} is not left-to-right`)
  const code = document.querySelector('.viz .line')
  if (code && parseFloat(getComputedStyle(code).fontSize) < 12) problems.push('the code is too small to read')
  return problems
}

const settle = (page) => page.evaluate(() => new Promise((r) => { requestAnimationFrame(() => requestAnimationFrame(r)) }))
const place = async (page) => Number((await page.locator('.viz-dock .place').innerText()).split('/')[0])
const total = async (page) => Number((await page.locator('.viz-dock .place').innerText()).split('/')[1])
const jump = (page, step) => page.locator('.slider input').evaluate((el, value) => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, value)
  el.dispatchEvent(new Event('input', { bubbles: true }))
}, String(step - 1))
const text = (page) => page.evaluate(() => ['.picture', '.console', '.say', '.event', '.source .active'].map((s) => document.querySelector(s)?.innerText).join('\n--\n'))
const must = (ok, message) => { if (!ok) throw new Error(message) }

export function visualizerUses({ open, visit, inspect, database, expectEqual, picture, origin }) {
  const show = async (page, id, step) => {
    await visit(page, `visualizer/${id}`)
    await page.waitForSelector('.viz')
    if (step) await jump(page, step)
    await settle(page)
  }
  const start = async (options, id, step) => {
    const opened = await open({ width: 1440, height: 900, ...options })
    await show(opened.page, id, step)
    return opened
  }

  const layouts = Object.fromEntries(SIZES.flatMap(([width, height], i) => [['en', 'dark'], ['ar', 'light'], ['en', 'light'], ['ar', 'dark']].filter((_, j) => (i + j) % 2 === 0 || [390, 1440].includes(width)).map(([lang, theme]) => [
    `visualizer: every program fits ${width}x${height} ${lang} ${theme}`, async () => {
      const { page, context, errors } = await open({ width, height, lang, theme, full: lang === 'ar' })
      const found = []
      const note = async (where) => { for (const p of [...await page.evaluate(inspect), ...await page.evaluate(look)]) found.push(`${where}: ${p}`) }
      await visit(page, 'visualizer')
      await page.waitForSelector('.viz-catalog')
      for (const p of await page.evaluate(inspect)) found.push(`list: ${p}`)
      for (const id of examples) {
        await show(page, id)
        const last = await total(page)
        // The names of exceptions are the longest ones, and they are in the stack only for a moment.
        const catching = id === 'exception-path' ? [18, 19] : []
        for (const step of [Math.round(last * 0.35), Math.round(last * 0.7), last - 3, ...catching]) {
          await jump(page, step)
          await settle(page)
          if (await page.locator('.viz.wide').count()) {
            if (step === catching[0]) await page.locator('.object .title').click()
            await note(`${id} ${step}`)
            continue
          }
          for (const tab of TABS) {
            await page.locator(`#tab-${tab}`).click()
            if (step === catching[0] && tab === 'heap') await page.locator('.object .title').click()
            await settle(page)
            await note(`${id} ${step} ${tab}`)
            must(await place(page) === step, `${id}: the step is lost when the view changes`)
          }
          await page.locator('#tab-code').click()
        }
      }
      must(!errors.length, errors[0])
      must(!found.length, `${found.length} problems: ${[...new Set(found)].slice(0, 4).join(' | ')}`)
      await context.close()
    },
  ])))

  return {
    ...layouts,
    async 'visualizer: going back shows exactly the earlier picture, and a jump shows the same as walking there'() {
      const { page, context, errors } = await open({ width: 1440, height: 900 })
      for (const id of examples) {
        await show(page, id)
        await page.getByLabel('Ask me first').uncheck()
        const last = await total(page)
        const seen = [await text(page)]
        for (let i = 2; i <= last; i++) { await page.keyboard.press('ArrowRight'); must(await place(page) === i, `${id}: step ${i} is missing`); seen.push(await text(page)) }
        must(new Set(seen).size === last, `${id}: two steps look the same`)
        for (let i = last - 1; i >= 1; i--) { await page.keyboard.press('ArrowLeft'); must(await text(page) === seen[i - 1], `${id}: step ${i} looks different on the way back`) }
        for (const step of [last, 2, Math.ceil(last / 2)]) { await jump(page, step); must(await text(page) === seen[step - 1], `${id}: a jump to ${step} looks different`) }
      }
      must(!errors.length, errors[0])
      await context.close()
    },
    async 'visualizer: plays at the chosen speed, pauses, and stops at the end'() {
      const { page, context } = await start({}, 'primitive-copy')
      await page.getByLabel('Ask me first').uncheck()
      await page.getByRole('button', { name: 'Play' }).click()
      await page.clock.runFor(1790)
      must(await place(page) === 1, 'too fast')
      await page.clock.runFor(20)
      must(await place(page) === 2, 'did not go on')
      await page.getByLabel('Speed').selectOption('2')
      await page.clock.runFor(1850)
      must(await place(page) === 4, `2x is at ${await place(page)}`)
      await page.getByRole('button', { name: 'Pause' }).click()
      await page.clock.runFor(20_000)
      must(await place(page) === 4, 'a pause does not hold')
      await page.getByLabel('Speed').selectOption('0.25')
      await page.getByRole('button', { name: 'Play' }).click()
      await page.clock.runFor(7100)
      must(await place(page) === 4, '0.25x is too fast')
      await page.clock.runFor(60_000)
      must(await place(page) === 9 && await page.getByRole('button', { name: 'Play' }).count() === 1, 'does not stop at the end')
      await page.getByRole('button', { name: 'Restart' }).click()
      must(await place(page) === 1, 'restart')
      await context.close()
    },
    async 'visualizer: stops playing when the student moves, opens another program, hides the tab or leaves'() {
      const { page, context, errors } = await start({}, 'array-loop')
      const play = () => page.getByRole('button', { name: 'Play' }).click()
      await play()
      await page.clock.runFor(1850)
      await jump(page, 10)
      await page.clock.runFor(10_000)
      must(await place(page) === 10, 'plays on after a jump')
      await play()
      await visit(page, 'visualizer/shared-object')
      await page.waitForSelector('h1:has-text("Two references")')
      await page.waitForSelector('.viz')
      await page.clock.runFor(10_000)
      must(await place(page) === 1, 'the next program starts by itself')
      await play()
      await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')) })
      await page.clock.runFor(10_000)
      must(await place(page) === 1, 'plays in a hidden tab')
      await play()
      await visit(page, 'topics')
      await page.clock.runFor(10_000)
      must(!errors.length, errors[0])
      await context.close()
    },
    async 'visualizer: many quick presses never skip or double a step'() {
      const { page, context } = await start({}, 'recursion')
      await page.getByLabel('Ask me first').uncheck()
      await page.evaluate(() => { for (let i = 0; i < 9; i++) document.querySelector('.play').click() })
      await page.clock.runFor(1850)
      must(await place(page) === 2, `at ${await place(page)} after one interval`)
      await page.evaluate(() => { for (let i = 0; i < 50; i++) dispatchEvent(new KeyboardEvent('keydown', { key: i % 2 ? 'ArrowLeft' : 'ArrowRight' })) })
      must(await place(page) === 2, `at ${await place(page)} after 25 steps there and back`)
      for (let i = 0; i < 30; i++) { await page.keyboard.press('End'); await page.keyboard.press('ArrowRight'); await page.keyboard.press('Home') }
      must(await place(page) === 1, 'restart')
      await context.close()
    },
    async 'visualizer: the keyboard works and leaves controls and the code editor alone'() {
      const { page, context } = await start({}, 'array-loop')
      await page.keyboard.press('ArrowRight')
      await page.keyboard.press('ArrowRight')
      await page.keyboard.press('ArrowLeft')
      must(await place(page) === 2, 'arrows')
      await page.keyboard.press('Space')
      must(await page.getByRole('button', { name: 'Pause' }).count() === 1, 'Space plays')
      await page.keyboard.press('Space')
      await page.keyboard.press('Home')
      must(await place(page) === 1, 'Home')
      // A slider and a list use the arrow keys themselves, so one press is one step and never two.
      await page.locator('.slider input').focus()
      await page.keyboard.press('ArrowRight')
      must(await place(page) === 2, `slider: ${await place(page)}`)
      await page.getByLabel('Speed').focus()
      await page.keyboard.press('ArrowDown')
      must(await place(page) === 2, 'the list of speeds moved the program')
      // Space on a focused button presses only this button.
      await page.getByRole('button', { name: 'Next event' }).focus()
      await page.keyboard.press('Space')
      must(await place(page) === 3 && await page.getByRole('button', { name: 'Play' }).count() === 1, 'Space on a button also played')
      must(await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle) === 'solid', 'the focus is not visible')
      await page.keyboard.press('Control+k')
      await page.keyboard.press('ArrowRight')
      await page.keyboard.press('Escape')
      must(await place(page) === 3, 'the search moved the program')
      await visit(page, 't/arrays-2d/problem/p1')
      await page.click('.cm-content')
      await page.keyboard.press('Control+Home')
      await page.keyboard.type('// a b')
      must((await page.locator('.cm-line').first().innerText()).startsWith('// a b'), 'the editor lost keys')
      await context.close()
    },
    async 'visualizer: everything can be reached with Tab'() {
      const { page, context } = await start({}, 'shared-object', 12)
      const names = new Set()
      await page.locator('main').focus()
      for (let i = 0; i < 40; i++) { await page.keyboard.press('Tab'); names.add(await page.evaluate(() => (document.activeElement.getAttribute('aria-label') ?? document.activeElement.innerText ?? '').trim().replace(/\s+/g, ' '))) }
      for (const wanted of ['Restart', 'Previous event', 'Play', 'Next event', 'Step', 'Speed', 'All steps']) must(names.has(wanted), `no Tab stop: ${wanted}`)
      must([...names].some((n) => n.startsWith('s1 Student')) && [...names].some((n) => n.startsWith('Student#1')), 'a variable or an object cannot be reached')
      await context.close()
    },
    async 'visualizer: a reference shows its object, and an object shows its references'() {
      const { page, context } = await start({}, 'shared-object', 12)
      await page.locator('.slot.reference', { hasText: 's2' }).click()
      must(await page.locator('.wires .lit').count() === 1, 'one arrow for one reference')
      must(await page.locator('[data-object="Student#1"].linked').count() === 1, 'the target is not marked')
      must(/Declared type\s*Student/.test(await page.locator('.inspector').innerText()), 'no declared type')
      await page.locator('[data-object="Student#1"] .title').click()
      must(await page.locator('.wires .lit').count() === 2, 'both arrows')
      must(await page.locator('.slot.linked').count() === 2, 'both variables')
      const facts = await page.locator('.inspector').innerText()
      must(/main\(\): s1.*main\(\): s2/s.test(facts) && /not an address/.test(facts), facts)
      await page.locator('.inspector dd button').click()
      must(await place(page) === 3, 'the step of the creation')
      await page.keyboard.press('Escape')
      must(await page.locator('.inspector').count() === 0, 'Escape closes the details')
      await page.getByLabel('Arrows').uncheck()
      must(await page.locator('.wires').count() === 0, 'the arrows are still there')
      await show(page, 'recursion', 18)
      const rows = await page.locator('.frame .slot').count()
      await page.getByLabel('Only the running call').check()
      must(rows === 4 && await page.locator('.frame .slot').count() === 1 && await page.locator('.frame').count() === 5, 'only the running call is open')
      await context.close()
    },
    async 'visualizer: a caught exception is never shown as lost before its block is over, in both languages'() {
      const words = {
        en: { lost: 'Nothing leads here any more', flying: 'only the exception that is on its way', caught: 'main(): caught exception, not stored yet', stack: 'operand stack', no: 'It is not a variable of the program', e: 'main(): e', gone: 'garbage collection', badge: ['thrown', 'caught'] },
        ar: { lost: 'لا يقود إليه أي مرجع الآن', flying: 'الاستثناء الذي في طريقه الآن فقط', caught: 'main(): استثناء مُلتقَط لم يُحفظ في متغير بعد', stack: 'operand stack', no: 'وهو ليس متغيرًا في البرنامج', e: 'main(): e', gone: 'garbage collection', badge: ['مرمي', 'مُلتقَط'] },
      }
      for (const [width, height] of [[1440, 900], [390, 844]]) for (const lang of ['en', 'ar']) {
        const { page, context } = await start({ width, height, lang, full: lang === 'ar' }, 'exception-path', 17)
        const w = words[lang], phone = width < 1024
        if (phone) await page.locator('#tab-heap').click()
        await page.locator('.object .title').click()
        const plain = (s) => s.replace(/[\u2066-\u2069\u200b]/g, '').replace(/\s+/g, ' ')
        const seen = async () => ({ card: plain(await page.locator('.object').innerText()), facts: plain(await page.locator('.inspector').innerText()), lost: await page.locator('.object.lost').count() })
        const expected = {
          17: ({ card, facts, lost }) => !lost && card.includes(w.badge[0]) && facts.includes(w.flying) && !facts.includes(w.gone),
          18: ({ card, facts, lost }) => !lost && !card.includes(w.lost) && card.includes(w.badge[1]) && (!phone || card.includes(w.caught)) && facts.includes(w.caught) && facts.includes(w.stack) && facts.includes(w.no) && !facts.includes(w.gone),
          19: ({ card, facts, lost }) => !lost && (!phone || card.includes(w.e)) && facts.includes(w.e) && !facts.includes(w.stack) && !facts.includes(w.gone),
          20: ({ card, facts, lost }) => lost === 1 && card.includes(w.lost) && facts.includes(w.gone),
        }
        const check = async (step, way) => {
          await settle(page)
          must(await place(page) === step, `${way}: at ${await place(page)}`)
          const now = await seen()
          must(expected[step](now), `${width} ${lang}, step ${step}, ${way}: ${JSON.stringify(now)}`)
        }
        const [restart, back, next] = [0, 1, 2].map((i) => page.locator('.transport .tool').nth(i))
        for (const step of [18, 19, 20]) { await next.click(); await check(step, 'forward') }
        for (const step of [19, 18, 17]) { await back.click(); await check(step, 'back') }
        for (const step of [20, 18, 19, 17, 18]) { await jump(page, step); await check(step, 'jump') }
        await restart.click()
        await jump(page, 18)
        await check(18, 'after a restart')
        await picture(page, `visualizer-caught-${width}-${lang}`)
        // The place in the call is named by words and has no type, so nobody takes it for a variable.
        if (phone) await page.locator('#tab-stack').click()
        const row = page.locator('.frame.active .slot')
        must(await row.count() === 1 && plain(await row.innerText()).includes(w.caught.slice(8)), `the row in the call: ${await row.allInnerTexts()}`)
        await row.click()
        const slot = plain(await page.locator('.inspector').innerText())
        must(slot.includes(w.caught.slice(8)) && slot.includes(w.stack) && !/Declared type|النوع المعلن/.test(slot), slot)
        must(await page.locator('.inspector h4 code').count() === 0, 'words are shown as code')
        if (!phone) must(await page.locator('.wires .lit').count() === 1, 'no arrow to the exception')
        await context.close()
      }
    },
    async 'visualizer: the console adds the new output, marks it and takes it back'() {
      const { page, context } = await start({}, 'constructor-order', 16)
      const now = () => page.locator('.viz-panel.console pre').innerText()
      must(await now() === 'Animal: none\nDog: 4 legs\n' || await now() === 'Animal: none\nDog: 4 legs', await now())
      must(await page.locator('.console mark').innerText() === 'Dog: 4 legs\n' || (await page.locator('.console mark').innerText()).trim() === 'Dog: 4 legs', 'the new line is not marked')
      await page.keyboard.press('ArrowLeft')
      must((await now()).trim() === 'Animal: none' && await page.locator('.console mark').count() === 0, 'output of the future')
      await context.close()
    },
    async 'visualizer: predictions stop, reveal, explain and can be skipped or turned off, on a phone too'() {
      for (const [width, height, lang] of [[1440, 900, 'en'], [390, 844, 'ar']]) {
        const { page, context } = await open({ width, height, lang, full: lang === 'ar' })
        await show(page, 'shared-object', 10)
        await page.locator('.play').click()
        await page.clock.runFor(1850)
        must(await page.locator('.ask').count() === 1 && await place(page) === 10, 'no question')
        await page.clock.runFor(10_000)
        must(await place(page) === 10, 'plays on during a question')
        must(!await page.getByText('Student#1', { exact: true }).nth(3).count(), 'the answer is visible')
        await picture(page, `visualizer-question-${lang}`)
        await page.locator('.answers button', { hasText: '2' }).click()
        must(await place(page) === 11 && await page.locator('.verdict.wrong').count() === 1, 'a wrong answer')
        await picture(page, `visualizer-answer-${lang}`)
        await page.locator('.transport .tool').nth(2).click()
        must(await page.locator('.verdict').count() === 0, 'the verdict stays at another step')
        await page.locator('.transport .tool').nth(2).click()
        await page.locator('.answers button', { hasText: 'Omar' }).click()
        must(await place(page) === 13 && await page.locator('.verdict.right').count() === 1, 'a right answer')
        await page.locator('.transport .tool').first().click()
        await jump(page, 10)
        await page.locator('.transport .tool').nth(2).click()
        await page.locator('.ask .link').click()
        must(await place(page) === 11 && await page.locator('.verdict').count() === 0, 'skipping')
        await context.close()
      }
    },
    async 'visualizer: nothing is saved, and progress stays exactly as it was'() {
      const { page, context } = await open({ width: 1440, height: 900, full: true })
      const before = await database(page)
      const stored = () => page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, document.cookie]))
      const other = await stored()
      for (const id of examples) {
        await show(page, id)
        for (let guard = 0; await place(page) < await total(page) && guard < 60; guard++) {
          await page.keyboard.press('ArrowRight')
          if (await page.locator('.ask').count()) await page.locator('.answers button').first().click()
        }
        must(await place(page) === await total(page), `${id} does not end`)
      }
      await page.waitForTimeout(300)
      expectEqual(await database(page), before, 'the saved progress')
      expectEqual(await stored(), other, 'other storage')
      await context.close()
    },
    async 'visualizer: asks no other server, sends nothing and never loads Java'() {
      const { page, context } = await open({ width: 1440, height: 900 })
      const asked = []
      page.on('request', (r) => asked.push([r.method(), r.url()]))
      await visit(page, 'visualizer')
      for (const id of examples) await show(page, id, 5)
      const wrong = asked.filter(([method, url]) => method !== 'GET' || !url.startsWith(origin) || /java\/|cheerpj/i.test(url.slice(origin.length)))
      must(asked.length >= examples.length * 2 && !wrong.length, `${asked.length} requests, ${wrong.join()}`)
      must(await page.locator('iframe').count() === 0, 'a Java frame')
      await context.close()
    },
    async 'visualizer: loads an example only when it is opened'() {
      const { page, context } = await open({ width: 1440, height: 900 })
      const asked = []
      page.on('request', (r) => asked.push(r.url()))
      for (const route of ['topics', 't/polymorphism', 'exam', 'review']) await visit(page, route)
      must(!asked.some((u) => /Visualizer|shared-object/.test(u)), 'other pages load the visualizer')
      await show(page, 'shared-object')
      must(asked.filter((u) => /shared-object/.test(u)).length === 2, 'the program and its recording')
      must(!asked.some((u) => /array-list|recursion/.test(u)), 'other examples are loaded too')
      await context.close()
    },
    async 'visualizer: works offline, also for a program that was never opened'() {
      const { page, context } = await open({ width: 1440, height: 900, worker: true, clock: false })
      await page.evaluate(() => navigator.serviceWorker.ready)
      await page.waitForFunction(async () => { for (const name of await caches.keys()) if ((await (await caches.open(name)).keys()).some((r) => /exception-path/.test(r.url))) return true })
      await context.setOffline(true)
      await page.reload()
      await page.waitForSelector('main h1')
      await show(page, 'exception-path', 18)
      must(await page.locator('.slot, .object').count() > 0, 'no picture')
      await context.close()
    },
    async 'visualizer: says so when an example cannot be loaded or its recording is wrong'() {
      const { page, context } = await open({ width: 1440, height: 900, before: async (p) => {
        await p.route(/recursion-.*\.js/, (route) => route.abort())
        await p.route(/shared-object-.*\.js/, async (route) => { const r = await route.fetch(); await route.fulfill({ response: r, body: (await r.text()).replaceAll('"allocate"', '"teleport"').replaceAll('`allocate`', '`teleport`').replaceAll('kind:"allocate', 'kind:"teleport') }) })
      } })
      for (const [id, message] of [['recursion', ''], ['shared-object', 'not supported']]) {
        await visit(page, `visualizer/${id}`)
        await page.waitForSelector('main [role=alert]')
        must((await page.locator('main').innerText()).includes(message), `${id}: ${await page.locator('main').innerText()}`)
      }
      await visit(page, 'visualizer/no-such-program')
      await page.waitForSelector('.viz-catalog')
      await context.close()
    },
    async 'visualizer: a page that cannot be loaded leaves the rest of the app usable'() {
      const { page, context } = await open({ width: 390, height: 844, before: (p) => p.route(/VisualizerPage-.*\.js/, (route) => route.abort()) })
      await visit(page, 'visualizer')
      await page.waitForSelector('h1:has-text("This page could not be shown")')
      await picture(page, 'visualizer-lost')
      await visit(page, 'topics')
      must(/Path/.test(await page.locator('main h1').innerText()), 'the path does not open')
      await context.close()
    },
    async 'visualizer: moves nothing for students who asked for less motion'() {
      const { page, context } = await start({}, 'shared-object', 12)
      const moving = () => page.locator('.slot.fresh').first().evaluate((e) => getComputedStyle(e).animationName)
      must(await moving() === 'arrive', 'no animation by default')
      await page.emulateMedia({ reducedMotion: 'reduce' })
      must(await moving() === 'none', 'still moves')
      await context.close()
    },
    async 'visualizer: a change is marked by a sign and by words, not only by colour'() {
      const { page, context } = await start({}, 'shared-object', 12)
      const row = page.locator('.slot.fresh').first()
      must(await row.locator('.pointer').count() === 1 && /changed in this step/.test(await row.textContent()), 'the changed field')
      await show(page, 'reassign-reference', 20)
      must(/Nothing leads here any more/.test(await page.locator('.object.lost').innerText()), 'the object without references')
      must(/running/.test(await page.locator('.frame.active').innerText()), 'the running call')
      await context.close()
    },
    async 'visualizer: is found from the side bar, the path and the search'() {
      const { page, context } = await open({ width: 1440, height: 900 })
      await page.locator('.side a', { hasText: 'Visualizer' }).click()
      await page.waitForSelector('.viz-catalog')
      await visit(page, 'topics')
      await page.locator('main a', { hasText: 'visualizer' }).click()
      await page.waitForSelector('.viz-catalog')
      await page.keyboard.press('Control+k')
      await page.keyboard.type('visual')
      must(await page.locator('.search li', { hasText: 'Visualizer' }).count() === 1, 'the search')
      await context.close()
    },
  }
}
