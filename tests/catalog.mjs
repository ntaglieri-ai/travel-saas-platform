import assert from 'node:assert/strict'
import { filterOffers, stateOf, quote, categories } from '../lib/catalog.ts'
const a = {
  title: 'Città d’arte',
  destination: 'Roma',
  category: 'Viaggi di gruppo',
  price: 249.99,
  departure: '2027-05-01',
  expires: '2027-04-15',
  status: 'Pubblicata',
  seats: null,
}
const b = {
  ...a,
  title: 'Weekend',
  category: 'Capitali & Weekend',
  price: 199,
  departure: '2027-06-01',
  status: 'Bozza',
}
const today = '2027-04-15'
assert.equal(stateOf(a, today), 'Pubblicata')
assert.equal(stateOf(a, '2027-04-16'), 'Scaduta')
assert.equal(stateOf({ ...a, seats: 0 }, today), 'Esaurita')
assert.equal(stateOf(b, '2027-08-01'), 'Bozza')
assert.deepEqual(filterOffers([a, b], today, 'roma CITTA', 'Viaggi di gruppo', 'Pubblicata', 'departure'), [
  a,
])
assert.deepEqual(filterOffers([a, b], today, '', '', '', 'price'), [b, a])
assert.deepEqual(filterOffers([a, b], today, '', '', 'Scaduta', 'expiry'), [])
assert.equal(quote(249.99, 3), '749.97')
assert.equal(quote(0.1, 3), '0.30')
assert.equal(quote(99, 0), '')
assert.equal(quote(99, 1.5), '')
assert.ok(categories.includes('Viaggi di nozze'))
console.log('PASS: catalog filters, availability, expiry, groups, quotation')
