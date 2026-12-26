import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { fake } = await vi.hoisted(() => import('./idb.fixture.ts'))
vi.mock('idb', () => ({ openDB: async () => fake.db }))

/** Messages reach every other tab that listens at that moment, like in a browser. `lost` is a browser that never delivers them. */
const net = { tabs: [] as Channel[], sent: [] as unknown[], lost: false }
class Channel {
  onmessage?: (event: { data: unknown }) => void
  constructor() { net.tabs.push(this) }
  postMessage(data: unknown) {
    net.sent.push(data)
    if (!net.lost) for (const tab of net.tabs) if (tab !== this) queueMicrotask(() => tab.onmessage?.({ data }))
  }
}

type Tab = typeof import('./store.ts')
/** Every tab has its own memory. They share the database and the messages. */
const newTab = async (): Promise<Tab> => { vi.resetModules(); return import('./store.ts') }
const open = async () => { const tab = await newTab(); await tab.openStore(); return tab }
const settled = async () => { for (let i = 0; i < 3; i++) await fake.rest() }

const T = 'arrays-2d'
const DAY = 86_400_000
const START = Date.parse('2026-12-01T09:00:00+03:00')
/** Different in every store and in every value, so that one foreign entry is enough to fail. */
const progress = (name: string, n: number, exams = n) => ({
  format: 'cs102-progress', version: 1, savedAt: new Date(START).toISOString(),
  attempts: Array.from({ length: n }, (_, i) => ({ id: `${name}-a${i}`, kind: 'question', topic: T, item: `q${i + 1}`, correct: i % 2 === 0, given: `${i}`, at: START + n * DAY + i })),
  drafts: Array.from({ length: n }, (_, i) => ({ id: `${T}/p${i + 1}`, files: { 'Main.java': `// ${name} ${i}` }, hints: 0, tried: [] })),
  exams: Array.from({ length: exams }, (_, i) => ({ id: `quiz-1-${name}${i}`, preset: 'quiz-1', startedAt: START + i, minutes: 10, items: [{ kind: 'question', topic: T, item: 'q1', points: 1 }] })),
  settings: { language: 'en', suggestions: true, presets: {}, grades: {}, goal: 50 + n, plan: { done: [], notes: {} } },
  learning: { version: 1, sessions: [{ id: `${name}-s`, startedAt: START, minutes: 10, seconds: 60, steps: [{ role: 'predict', topic: T, kind: 'trace', item: 't1', minutes: 4 }] }], skipped: {} },
})
const OLD = progress('old', 4)
const NEW = progress('new', 2, 0)
const NEWER = progress('newer', 3, 1)

const plain = (x: unknown) => JSON.parse(JSON.stringify(x))
const byId = (all: unknown[]) => plain(all).map(({ key: _, ...x }: Record<string, unknown>) => x).sort((a: { id: string }, b: { id: string }) => (a.id < b.id ? -1 : 1))
const content = ({ attempts, drafts, exams, settings, learning }: { attempts: unknown[]; drafts: unknown[]; exams: unknown[]; settings: unknown; learning?: unknown }) => ({ attempts: byId(attempts), drafts: byId(drafts), exams: byId(exams), settings: plain(settings), learning: plain(learning ?? null) })
const saved = () => { const { attempts, drafts, exams, settings } = fake.box.disk; return content({ attempts: [...attempts.values()], drafts: [...drafts.values()], exams: [...exams.values()], settings: settings.get('main'), learning: settings.get('learning') }) }
const shown = (tab: Tab) => { const s = tab.getState(); return content({ ...s, drafts: Object.values(s.drafts) }) }
const file = async (tab: Tab) => { const text = await tab.freshBackup(); return text ? content(JSON.parse(text)) : undefined }
const nameOf = (x: ReturnType<typeof content>) => [OLD, NEW, NEWER].map((p) => p.attempts[0].id.split('-')[0]).find((name) => JSON.stringify(x).includes(`"${name}-`))
/** One of the known generations, complete. */
const kinds: Record<string, ReturnType<typeof content>> = {}

/** Stops the next read of `store` until the test goes on. Later ones are not stopped. */
function stop(store: string, key?: string) {
  let go!: () => void
  let arrived!: () => void
  const reached = new Promise<void>((r) => { arrived = r })
  fake.box.slow = (name, k) => {
    if (name !== store || k !== key) return
    fake.box.slow = undefined
    arrived()
    return new Promise((r) => { go = r })
  }
  return { reached, go: () => go() }
}

/** What every tab must keep at any time: one whole generation, and the saved one unless it knows that it is old. An old one exports and saves nothing. */
async function expectWhole(tab: Tab, what: unknown = '') {
  const { stale, ready } = tab.getState()
  expect([what, ready]).toEqual([what, true])
  if (!stale) {
    expect({ what, ...shown(tab) }).toEqual({ what, ...saved() })
    expect([what, tab.progressId()]).toEqual([what, fake.box.disk.settings.get('epoch') ?? 0])
    expect(await file(tab)).toEqual(saved())
    return
  }
  const before = saved()
  expect([what, await file(tab)]).toEqual([what, undefined])
  tab.saveDraft({ id: `${T}/p1`, files: { 'Main.java': 'late' }, hints: 0, tried: [] })
  await settled()
  expect(saved()).toEqual(before)
}
const expectReload = async (wanted: keyof typeof kinds) => {
  expect(saved()).toEqual(kinds[wanted])
  const again = await open()
  expect(again.getState().stale).toBeFalsy()
  expect(await file(again)).toEqual(kinds[wanted])
}

let importer: Tab
beforeEach(async () => {
  net.tabs = []; net.sent = []; net.lost = false
  vi.stubGlobal('document', {})
  vi.stubGlobal('BroadcastChannel', Channel)
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  await fake.rest()
  fake.wipe()
  importer = await open()
  for (const p of [NEWER, NEW, OLD]) {
    await importer.importProgress(JSON.stringify(p))
    kinds[p.attempts[0].id.split('-')[0]] = saved()
  }
})
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals() })
const load = (p: typeof OLD, tab = importer) => tab.importProgress(JSON.stringify(p))
/** The timer of a refresh ends, and what it started too. */
const refreshed = async () => { vi.advanceTimersByTime(300); await settled() }
const answer = (item: string) => ({ kind: 'question' as const, topic: T, item, correct: true, given: '0' })

describe('a tab that starts while another one replaces the progress', () => {
  it.each(['attempts', 'drafts', 'exams'])('never mixes two of them when the import comes before it has read the %s', async (store) => {
    const tab = await newTab()
    const nothing = shown(tab)
    const gate = stop(store)
    const starting = tab.openStore()
    await gate.reached
    await load(NEW)
    gate.go()
    await starting
    await settled()
    expect([nothing, kinds.old, kinds.new]).toContainEqual(shown(tab))
    // The message came before the end of the load, and the load must not forget it.
    expect(tab.getState().stale).toBe(true)
    await expectWhole(tab)
    await expectReload('new')
  })
  it.each(['attempts', 'drafts', 'exams'])('shows one of them completely when it is stopped before the %s and hears nothing', async (store) => {
    net.lost = true
    const tab = await newTab()
    const gate = stop(store)
    const starting = tab.openStore()
    await gate.reached
    await load(NEW)
    gate.go()
    await starting
    await settled()
    // It can not know about the import yet, but what it shows belongs together, also with the number of the progress.
    expect(shown(tab)).toEqual(kinds.old)
    expect(tab.progressId()).not.toBe(fake.box.disk.settings.get('epoch'))
    expect(await file(tab)).toBeUndefined()
    await expectWhole(tab)
    await expectReload('new')
  })
  it.each(['main', 'learning', 'recovery', 'epoch'])('nor when it comes before it has read the setting "%s"', async (key) => {
    const tab = await newTab()
    let passed = key === 'learning' ? 1 : 0
    const gate = stop('settings', key)
    const slow = fake.box.slow!
    // The first read of "learning" belongs to the migration.
    fake.box.slow = (name, k) => (name === 'settings' && k === key && passed-- > 0 ? undefined : slow(name, k))
    const starting = tab.openStore()
    await Promise.race([gate.reached, starting])
    await load(NEW)
    gate.go()
    await starting
    await settled()
    await expectWhole(tab, key)
    await expectReload('new')
  })
  const replacements: [string, () => Promise<unknown>, string][] = [
    ['an import', () => load(NEW), 'new'],
    ['a recovery copy', () => importer.restoreProgress(importer.getState().recovery[0].savedAt), 'new'],
  ]
  describe.each([['with messages', false], ['without messages', true]])('%s', (_, lost) => {
    it.each(replacements)('at every moment: %s', async (_, replace, wanted) => {
      for (let moment = 0; moment < 70; moment++) {
        if (moment) { net.lost = false; await load(NEW); await load(OLD) }
        net.lost = lost
        const tab = await newTab()
        const starting = tab.openStore()
        for (let i = 0; i < moment; i++) await null
        await Promise.all([replace(), starting])
        await settled()
        expect(saved()).toEqual(kinds[wanted])
        const old = !tab.getState().stale && nameOf(shown(tab)) === 'old'
        // Nothing told this tab, but it notices before it writes a file or saves something.
        if (old) { expect([moment, lost]).toEqual([moment, true]); expect(shown(tab)).toEqual(kinds.old); expect(await file(tab)).toBeUndefined(); expect(tab.getState().stale).toBe(true) }
        await expectWhole(tab, moment)
      }
      await expectReload(wanted as 'new')
    }, 20_000)
  })
  it('at every moment of the update of old data: the imported study sessions stay', async () => {
    for (let moment = 0; moment < 70; moment++) {
      await load(OLD)
      fake.box.disk.settings.delete('learning')
      const tab = await newTab()
      const starting = tab.openStore()
      for (let i = 0; i < moment; i++) await null
      await Promise.all([load(NEW), starting])
      await settled()
      expect({ moment, ...saved() }).toEqual({ moment, ...kinds.new })
      await expectWhole(tab, moment)
    }
    await expectReload('new')
  }, 20_000)
  it('two tabs that start after an update prepare the old data once', async () => {
    fake.box.disk.settings.delete('learning')
    fake.box.disk.settings.delete('recovery')
    await Promise.all([await newTab(), await newTab()].map((tab) => tab.openStore()))
    expect((fake.box.disk.settings.get('recovery') as unknown[]).length).toBe(1)
  })
})

describe('a tab that is already open', () => {
  it('does not mix two generations when an import comes during a refresh', async () => {
    const tab = await open()
    const third = await open()
    const gate = stop('drafts')
    third.addAttempt(answer('q6'))
    await settled()
    vi.advanceTimersByTime(300)
    await gate.reached
    await load(NEW)
    gate.go()
    await settled()
    expect(tab.getState().stale).toBe(true)
    await expectWhole(tab)
    await expectReload('new')
  })
  it('does not change to another generation silently, because its screen still has the old code', async () => {
    const tab = await open()
    const third = await open()
    third.addAttempt(answer('q6'))
    await settled()
    // The tab that imports is closed before it can tell anybody.
    net.lost = true
    await load(NEW)
    await refreshed()
    expect(tab.getState().stale).toBe(true)
    await expectWhole(tab)
    await expectReload('new')
  })
  it('keeps the newer state when two loads end in the wrong order', async () => {
    const tab = await open()
    const third = await open()
    const gate = stop('exams')
    third.addAttempt(answer('q5'))
    await settled()
    vi.advanceTimersByTime(300)
    await gate.reached
    // The importer has the same timer. Its load and the second one of this tab are fast.
    third.addAttempt(answer('q6'))
    await settled()
    await refreshed()
    expect(tab.getState().attempts.map((a) => a.item).slice(-2)).toEqual(['q5', 'q6'])
    expect(importer.getState().attempts.map((a) => a.item).slice(-2)).toEqual(['q5', 'q6'])
    gate.go()
    await settled()
    for (const each of [tab, importer, third]) await expectWhole(each)
  })
  it('keeps what the student did while it refreshed', async () => {
    const tab = await open()
    importer.addAttempt(answer('q5'))
    await settled()
    const gate = stop('exams')
    vi.advanceTimersByTime(300)
    await gate.reached
    const draft = { id: `${T}/p1`, files: { 'Main.java': 'typed now' }, hints: 1, tried: [] }
    tab.addAttempt(answer('q6'))
    tab.saveDraft(draft)
    gate.go()
    await settled()
    expect(tab.getState().attempts.map((a) => a.item).slice(-2)).toEqual(['q5', 'q6'])
    expect(tab.getState().drafts[draft.id]).toEqual(draft)
    await expectWhole(tab)
  })
  it('keeps answers that can not be saved when another tab saves something', async () => {
    const tab = await open()
    fake.box.refuse = (store) => store === 'attempts'
    tab.addAttempt(answer('q6'))
    await settled()
    fake.box.refuse = undefined
    importer.addAttempt(answer('q5'))
    await settled()
    await refreshed()
    expect(tab.getState().attempts.at(-1)!.item).toBe('q6')
    expect((await file(tab))!.attempts).toHaveLength(OLD.attempts.length + 1)
  })
  it('is told about an import even when the importing tab can not read it back', async () => {
    const tab = await open()
    const gate = stop('attempts')
    const importing = load(NEW)
    await gate.reached
    await settled()
    expect(tab.getState().stale).toBe(true)
    gate.go()
    await importing
    await expectWhole(importer)
  })
  it('saves and exports nothing of the old progress, whatever it tries', async () => {
    const tab = await open()
    net.lost = true
    await load(NEW)
    expect(await file(tab)).toBeUndefined()
    expect(tab.getState().stale).toBe(true)
    tab.addAttempt(answer('q6'))
    tab.saveSettings({ goal: 99 })
    tab.saveLearning({ sessions: [] })
    tab.saveExam(OLD.exams[0] as Parameters<Tab['saveExam']>[0])
    tab.updateExam(OLD.exams[0].id, (e) => ({ ...e, finishedAt: START }))
    await settled()
    await expectWhole(tab)
    await expectReload('new')
  })
})

describe('two tabs that import', () => {
  it('one after the other', async () => {
    const tab = await open()
    await load(NEW)
    await settled()
    expect(tab.getState().stale).toBe(true)
    const again = await open()
    await load(NEWER, again)
    await settled()
    expect(importer.getState().stale).toBe(true)
    await expectWhole(importer)
    await expectWhole(again)
    await expectReload('newer')
  })
  it('at the same time, at every moment', async () => {
    for (let moment = 0; moment < 70; moment++) {
      const [a, b] = [await open(), await open()]
      const first = load(NEW, a)
      for (let i = 0; i < moment; i++) await null
      await Promise.all([first, load(NEWER, b)])
      await settled()
      expect(saved()).toEqual(kinds.newer)
      await expectWhole(a, moment)
      await expectWhole(b, moment)
    }
    await expectReload('newer')
  }, 20_000)
})

describe('nothing else changes', () => {
  it('for a start without anything saved', async () => {
    fake.wipe()
    const tab = await open()
    await settled()
    expect(tab.getState()).toMatchObject({ ready: true, attempts: [], drafts: {}, exams: [], recovery: [], unreadable: 0 })
    expect([tab.getState().stale, tab.getState().storageError]).toEqual([false, undefined])
    expect(JSON.parse((await tab.freshBackup())!)).toMatchObject({ attempts: [], drafts: [], exams: [] })
  })
  it('for a start with progress, and answers of two tabs reach both', async () => {
    const tab = await open()
    expect(shown(tab)).toEqual(kinds.old)
    expect(net.sent.filter((m) => m === 'replaced')).toHaveLength(3)
    tab.addAttempt(answer('q5'))
    importer.addAttempt(answer('q6'))
    await settled()
    await refreshed()
    for (const each of [tab, importer]) await expectWhole(each)
    expect(tab.getState().attempts).toHaveLength(OLD.attempts.length + 2)
  })
  it.each<[string, () => Promise<unknown>]>([
    ['is damaged', () => importer.importProgress('{')],
    ['does not fit', async () => { fake.box.refuse = (store) => store === 'drafts'; try { await load(NEW) } finally { fake.box.refuse = undefined } }],
  ])('when an import fails because it %s, also not for a tab that starts meanwhile', async (_, failing) => {
    const old = await open()
    const tab = await newTab()
    const gate = stop('drafts')
    const starting = tab.openStore()
    await gate.reached
    await expect(failing()).rejects.toThrow()
    gate.go()
    await starting
    await settled()
    for (const each of [old, tab, importer]) { expect(each.getState().stale).toBeFalsy(); expect(shown(each)).toEqual(kinds.old); await expectWhole(each) }
    await expectReload('old')
  })
  it('in a browser without BroadcastChannel', async () => {
    vi.stubGlobal('BroadcastChannel', undefined)
    const [tab, other] = [await open(), await open()]
    tab.addAttempt(answer('q5'))
    other.addAttempt(answer('q6'))
    await settled()
    // The file has the answers of both, although the tabs do not hear from each other.
    expect((await file(tab))!.attempts).toHaveLength(OLD.attempts.length + 2)
    await load(NEW, other)
    expect(await file(tab)).toBeUndefined()
    await expectWhole(tab)
    await expectWhole(other)
    await expectReload('new')
  })
})
