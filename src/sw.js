const CACHE = `cs102-${__VERSION__}`
const FILES = __FILES__
const scope = new URL('./', self.location).href
const urls = new Set(FILES.map((f) => new URL(f, scope).href))

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll([...urls].map((url) => new Request(url, { cache: 'no-cache' })))))
})

self.addEventListener('activate', (event) => {
  const stale = async () => {
    const names = await caches.keys()
    await Promise.all(names.filter((n) => n.startsWith('cs102-') && n !== CACHE).map((n) => caches.delete(n)))
    await self.clients.claim()
  }
  event.waitUntil(stale())
})

self.addEventListener('message', ({ data }) => {
  if (data === 'activate') self.skipWaiting()
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  url.hash = ''
  url.search = ''
  const href = url.href === `${scope}index.html` ? scope : url.href
  if (request.method !== 'GET' || request.headers.has('range') || !urls.has(href)) return
  event.respondWith(caches.open(CACHE).then(async (cache) => (await cache.match(href)) ?? fetch(request)))
})
