import assert from 'node:assert/strict'
import { matchesClient, groupRequests } from '../lib/crm.ts'
const c = { name: 'Nicolò De Luca', email: 'info@example.org', phone: '+39 333 123-4567' }
for (const q of ['', 'Luca nicolo', 'INFO@EXAMPLE', '3331234567', '+39 333']) assert.ok(matchesClient(c, q))
assert.equal(matchesClient({ ...c, email: null, phone: null }, '333'), false)
const rows = [
  { client_id: 'a', status: 'Richiesta' },
  { client_id: 'b', status: 'Persa' },
  { client_id: 'a', status: 'Preventivo' },
]
assert.deepEqual(groupRequests(rows, '').get('a'), [rows[0], rows[2]])
assert.deepEqual([...groupRequests(rows, 'Preventivo')], [['a', [rows[2]]]])
assert.equal(groupRequests(rows, 'Confermata').size, 0)
console.log('PASS CRM: contacts, formatted phone, accents, status and assignment')
