import assert from 'node:assert/strict'
import { itinerary } from '../app/proposta/itinerary.ts'

assert.deepEqual(itinerary('Partenza da Roma.\n\nArrivo in serata.'), [
  { title: '', text: 'Partenza da Roma.\n\nArrivo in serata.' },
])
assert.deepEqual(itinerary('In Sicilia\r\nGiorno 1 – Palermo\r\nMercato\r\n2° giorno: Cefalù\nMare\nGIORNO 3'), [
  { title: '', text: 'In Sicilia' },
  { title: 'Giorno 1 – Palermo', text: 'Mercato' },
  { title: '2° giorno: Cefalù', text: 'Mare' },
  { title: 'GIORNO 3', text: '' },
])
assert.equal(itinerary('Ogni giorno 1 pasto incluso.\n2 giorni liberi.').length, 1)
console.log('PASS: itinerario libero, introduzione e giornate')
