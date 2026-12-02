const CACHE = 'viaggio-v3'
// Trip covers live on other hosts (Unsplash, the agency's site): kept so they show offline.
const IMAGES = 'viaggio-images-v1'
const PRECACHE = ['/', '/manifest.webmanifest', '/icon-192', '/icon-512', '/images/speicherstadt.png']

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .catch(() => undefined),
  )
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE && key !== IMAGES).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  )
})

// Network-first so the app is always fresh online, with the last copy available offline.
self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) {
    if (request.destination === 'image') event.respondWith(cachedImage(request))
    return
  }

  event.respondWith(
    fetch(request)
      .then((response) => {
        // Redirects (e.g. /viaggio → portal for a phone without a trip) must not be cached as pages.
        if (response.ok && response.type === 'basic' && !response.redirected) {
          const copy = response.clone()
          caches.open(CACHE).then((cache) => cache.put(request, copy))
        }
        return response
      })
      .catch(() =>
        caches
          .match(request)
          .then((cached) => cached || (request.mode === 'navigate' ? offlinePage(url) : Response.error())),
      ),
  )
})

// Offline, a trip link or the app itself opens the last copy of the app; anything else the portal.
function offlinePage(url) {
  const toApp = url.pathname === '/viaggio' || url.searchParams.has('viaggio')
  return caches.match(toApp ? '/viaggio' : '/').then((page) => page || caches.match('/'))
}

// Cache first, refreshed in the background: covers rarely change and must work offline.
function cachedImage(request) {
  return caches.open(IMAGES).then((cache) =>
    cache.match(request).then((cached) => {
      const network = fetch(request)
        .then((response) => {
          if (response.ok || response.type === 'opaque') cache.put(request, response.clone())
          return response
        })
        .catch(() => cached || Response.error())
      return cached || network
    }),
  )
}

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
