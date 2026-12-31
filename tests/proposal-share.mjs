import assert from 'node:assert/strict'
import { waLink } from '../lib/desk.ts'
import { emailDraft, proposalMessage } from '../lib/proposal-share.ts'

const link = 'https://example.test/proposta#12345678-9abc-4def-b012-345678901234'
const proposal = proposalMessage("Côte d’Azur & città + mare", true, 'Matis Travel')
const details = proposalMessage('Málaga', false, 'Matis Travel')
assert.match(proposal.message, /accettare/)
assert.doesNotMatch(details.message, /accettare/)
assert.match(details.message, /Non occorre confermare/)
const text = proposal.message + '\n\n' + link
const mail = new URL(emailDraft(' name+test@example.org ', proposal.subject, text))
assert.equal(decodeURIComponent(mail.pathname), 'name+test@example.org')
assert.equal(mail.searchParams.get('subject'), proposal.subject)
assert.equal(mail.searchParams.get('body'), text.replaceAll('\n', '\r\n'))
assert.equal(mail.hash, '')
for (const bad of ['', 'name', 'a@b.org?cc=test@example.org', 'a@b.org,c@d.org', 'a@b.org\r\nBcc: other@site.it'])
  assert.equal(emailDraft(bad, 'Proposta', text), '')
assert.equal(emailDraft('a@b.org', 'Test\r\nBcc: other@site.it', text), '')
for (const phone of ['333 123 4567', '+39 3331234567','0039 333 123 4567']) {
  for (const web of [false,true]) {
    const wa = new URL(waLink(phone, text, web))
    assert.equal(wa.host, web ? 'web.whatsapp.com' : 'wa.me')
    assert.equal(web ? wa.searchParams.get('phone') : wa.pathname.slice(1), '393331234567')
    assert.equal(wa.searchParams.get('text'), text)
    assert.equal(wa.hash, '')
  }
}
assert.equal(waLink('1234',text,true),undefined)
console.log('PASS: WhatsApp, Web, email, recipient validation, proposal links')
