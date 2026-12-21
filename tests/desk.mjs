import { expiry, waLink, secureUrl } from '../lib/desk.ts'
import assert from 'node:assert/strict'
assert.equal(secureUrl('javascript:alert()'), undefined)
assert.equal(secureUrl('https://user:pass@example.com'), undefined)
assert.equal(secureUrl('https://example.com'), 'https://example.com/')
assert.equal(expiry('2026-01-01', '2026-02-01'), 'Scaduto')
assert.equal(expiry('2026-03-01', '2026-02-01'), 'In scadenza')
assert.equal(waLink('+39 333 1234567', 'A & B'), 'https://wa.me/393331234567?text=A%20%26%20B')
assert.equal(waLink('xxx', ''), undefined)
console.log('PASS: portal URLs, passport dates, WhatsApp formatting')
