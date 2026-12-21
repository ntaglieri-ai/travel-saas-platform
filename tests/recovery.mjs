import assert from 'node:assert/strict'
import { parseRecovery, passwordError } from '../lib/recovery.ts'
for (const hash of [
  '',
  '#error=expired',
  '#type=signup&access_token=a&refresh_token=b',
  '#type=recovery&access_token=a',
  '#type=recovery&error_code=otp_expired&access_token=a&refresh_token=b',
])
  assert.equal(parseRecovery(hash), null)
assert.deepEqual(parseRecovery('#access_token=a&refresh_token=b&type=recovery'), {
  access_token: 'a',
  refresh_token: 'b',
})
assert.ok(passwordError('short', 'short'))
assert.ok(passwordError('example1', 'example2'))
assert.equal(passwordError('example1', 'example1'), '')
console.log('PASS: recovery callbacks, invalid links, password length and confirmation')
