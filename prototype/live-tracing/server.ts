/** Development only: the page of the prototype in a real browser, with a record of everything it sends. */
import { createRequire } from 'node:module'
import path from 'node:path'
import type { AddressInfo } from 'node:net'
import { createServer } from 'vite'
import type { Fixture } from './fixtures.ts'
import type { OriginalRun } from './source.ts'
import type { TraceRequest, TraceResult } from './types.ts'

export interface Sent { url: string; method: string; body: boolean }

/** `real` keeps the cache of the browser, which Playwright turns off when requests can be blocked. */
export async function openPage({ real = false } = {}) {
  const name = process.env.BROWSER ?? 'chromium'
  const engine = createRequire(import.meta.url)('playwright')[name]
  const server = await createServer({ root: path.join(import.meta.dirname, '../..'), server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' })
  await server.listen()
  const origin = `http://127.0.0.1:${(server.httpServer!.address() as AddressInfo).port}`
  const browser = await engine.launch()
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } })
  const sent: Sent[] = []
  const errors: string[] = []
  context.on('request', (r: { url(): string; method(): string; postData(): string | null }) => sent.push({ url: r.url(), method: r.method(), body: r.postData() !== null }))
  // The recorded traces do not exist for this browser.
  if (!real) await context.route(/content\/visualizer\/recorded/, (route: { abort(): void }) => route.abort())
  const page = await context.newPage()
  page.on('pageerror', (e: Error) => errors.push(e.message))
  const url = `${origin}/prototype/live-tracing/index.html`
  const open = async (query = '') => {
    await page.goto(url + query)
    await page.waitForFunction('window.live')
    await page.evaluate('live.java.ready')
  }
  return {
    origin, page, sent, errors, open, version: `${name} ${browser.version()}`,
    trace: (request: TraceRequest): Promise<TraceResult> => page.evaluate(`live.source.trace(${JSON.stringify(request)})`),
    original: (f: Pick<Fixture, 'files'>): Promise<OriginalRun> => page.evaluate(`live.original(${JSON.stringify({ files: f.files })})`),
    close: async () => { await browser.close(); await server.close() },
  }
}
