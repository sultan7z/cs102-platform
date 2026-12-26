/** A small database in memory for Node: writes count only when the transaction ends well. scripts/verify-ui.mjs tests the real one. */
const KEYS: Record<string, string | undefined> = { attempts: 'key', drafts: 'id', exams: 'id' }
const box = { disk: {} as Record<string, Map<unknown, unknown>>, refuse: undefined as ((store: string, key: unknown) => boolean) | undefined, slow: undefined as ((store: string, key?: unknown) => Promise<void> | undefined) | undefined, next: 1 }
const wipe = () => { box.disk = { attempts: new Map(), drafts: new Map(), exams: new Map(), settings: new Map() }; box.refuse = undefined; box.slow = undefined }
const store = (data: typeof box.disk, name: string) => {
  const put = async (value: Record<string, unknown>, key?: unknown) => {
    const id = KEYS[name] ? value[KEYS[name]] ?? box.next++ : key
    if (box.refuse?.(name, id)) throw new Error('QuotaExceededError')
    data[name].set(id, structuredClone(KEYS[name] ? { ...value, [KEYS[name]]: id } : value))
  }
  return { getAll: async () => structuredClone([...data[name].values()]), get: async (key: unknown) => structuredClone(data[name].get(key)), clear: async () => data[name].clear(), put, add: put }
}
/** Transactions wait for each other, as they do for the same stores in a browser. */
let queue: Promise<void> = Promise.resolve()
const db = {
  getAll: async (name: string) => { await queue; await box.slow?.(name); return store(box.disk, name).getAll() },
  get: async (name: string, key: unknown) => { await queue; await box.slow?.(name, key); return store(box.disk, name).get(key) },
  transaction: (_: unknown, mode?: string) => {
    const turn = queue
    if (mode !== 'readwrite') {
      // Reading sees one moment, however long it takes, and the ones that read do not wait for each other.
      const seen = turn.then(() => Object.fromEntries(Object.entries(box.disk).map(([name, all]) => [name, new Map(all)])))
      queue = seen.then(() => {})
      const read = (name: string, act: 'get' | 'getAll') => async (key?: unknown) => { const data = await seen; await box.slow?.(name, key); return store(data, name)[act](key) }
      return { objectStore: (name: string) => ({ get: read(name, 'get'), getAll: read(name, 'getAll') }), done: Promise.resolve() }
    }
    let end!: () => void
    queue = new Promise((resolve) => { end = resolve })
    let draft: typeof box.disk | undefined
    const work = async () => { await turn; return (draft ??= Object.fromEntries(Object.entries(box.disk).map(([name, all]) => [name, new Map(all)]))) }
    // A write that fails ends its transaction, as in a browser.
    const later = (name: string) => Object.fromEntries(['getAll', 'get', 'clear', 'put', 'add'].map((act) => [act, async (...args: unknown[]) => {
      try { return await (store(await work(), name) as unknown as Record<string, (...a: unknown[]) => unknown>)[act](...args) } catch (e) { end(); throw e }
    }]))
    // Waiting for the end is what saves the writes. Without that they are gone, as after abort().
    const done = { catch: () => {}, then: (ended: () => void) => { box.disk = draft ?? box.disk; end(); ended() } }
    return { objectStore: later, abort: end, done }
  },
}
/** Kept here, so that a test can stop the clock of the app. */
const wait = setTimeout
const rest = async () => { let seen; do { seen = queue; await seen; await new Promise((r) => wait(r)) } while (seen !== queue) }

export const fake = { box, wipe, db, rest }
