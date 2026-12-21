// Only static assets and a neutral shell. Never cache portal, staff, API, RSC or token requests.
const CACHE = 'viaggio-v6'
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE)
    await cache.addAll(['/offline', '/images/speicherstadt.png'])
    const shell = await cache.match('/offline')
    const html = await shell.text()
    const assets = [...html.matchAll(/(?:src|href)="(\/_next\/static\/[^"]+)"/g)]
      .map(match => match[1].replaceAll('&amp;', '&'))
    await cache.addAll([...new Set(assets)])
  })())
  self.skipWaiting()
})
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (/^viaggio-(images-)?v[0-9]+$/.test(key) && key !== CACHE) await caches.delete(key)
    }
    await self.clients.claim()
  })())
})
self.addEventListener('fetch', event => {
  const request = event.request
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.searchParams.has('viaggio')) return
  if (request.mode === 'navigate' && url.pathname === '/viaggio' && !url.search) {
    event.respondWith(fetch(request).catch(async () => (await caches.match('/offline')) || Response.error()))
    return
  }
  if (!url.pathname.startsWith('/_next/static/') && !url.pathname.startsWith('/images/')) return
  event.respondWith((async () => {
    const cache = await caches.open(CACHE)
    const cached = await cache.match(request)
    if (cached) return cached
    const response = await fetch(request)
    if (response.ok && !response.redirected) await cache.put(request, response.clone()).catch(() => {})
    return response
  })())
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ('focus' in client) return client.focus()
      }
      return self.clients.openWindow('/viaggio')
    }),
  )
})
