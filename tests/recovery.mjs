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
import { recoveryLanding, matisRecoveryPath } from '../lib/recovery.ts'
const callback = '#access_token=example&refresh_token=sample&type=recovery'
assert.equal(recoveryLanding(callback), '/matis/recupero/nuova-password' + callback)
assert.equal(recoveryLanding('#error=access_denied&error_code=otp_expired'), matisRecoveryPath)
for (const hash of ['', '#itinerario', '#type=signup', '#type=invite', '#type=magiclink', '#access_token=example']) {
  assert.equal(recoveryLanding(hash), null)
}
console.log('PASS: Matis callback, expired link and normal traveller navigation')
