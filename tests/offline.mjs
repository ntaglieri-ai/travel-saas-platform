import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

const handlers = {}
const origin = 'https://test.invalid'
runInNewContext(readFileSync('public/sw.js','utf8'), {
  URL, self: { location: { origin }, addEventListener: (key, fn) => { handlers[key] = fn } },
})
for (const path of ['/', '/dashboard', '/dashboard/branding', '/viaggio?_rsc=x', '/?viaggio=abc',
  '/manifest.webmanifest', '/auth/callback', '/api/trip', '/icon-192', 'https://other.invalid/img.jpg']) {
  handlers.fetch({request:{method:'GET',mode:'navigate',url:new URL(path,origin).href},respondWith:()=>assert.fail(path)})
}
const tab = async char => {
  globalThis.document = {cookie:'vd_scope='+char.repeat(64)}
  return import('../lib/trip-token.ts?tab='+char)
}
const a = await tab('a')
const b = await tab('b')
for (const key of ['pending','amburgo:trip:v2','viaggio:meta:v1','amburgo:items:v2','amburgo:checklist:v1']) {
  assert.notEqual(a.storageKey(key), b.storageKey(key))
}
assert.notEqual(a.scope, a.readScope())
assert.equal(b.scope, b.readScope())
console.log('PASS: offline keys, tab switch, private routes excluded')
