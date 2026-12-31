import type { Proposal } from '@/app/proposta/card'
import { secureUrl, waLink, itDate } from '@/lib/desk'
import { emailDraft } from '@/lib/proposal-share'
import { proposalPhotos } from '@/lib/proposal-photos'

export function validPrice(amount: number) {
  return Number.isFinite(amount) && amount > 0 && amount <= 99999999.99 &&
    Math.round(amount * 100) / 100 === amount
}

export function hasContact(person: { phone?: string | null; email?: string | null }) {
  return !!(waLink(person.phone || '', '') || emailDraft(person.email || '', 'Viaggio', ''))
}

export function prepareProposal(input: Proposal) {
  const missing: string[] = []
  const body = { ...input, title: input.title.trim(), photo: secureUrl(input.photo) || '' }
  if (!body.title) {
    body.title = body.confirmation ? 'Proposta di viaggio' : 'Programma di viaggio'
    missing.push('Titolo → ' + body.title)
  }
  if (!body.program.trim()) {
    body.program = 'Per i dettagli del programma, contatta l’agenzia.'
    missing.push('Programma → invito a contattare l’agenzia')
  }
  if (!Number.isInteger(body.people) || body.people < 1 || body.people > 999) {
    body.people = 2
    missing.push('Partecipanti → 2 persone')
  }
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Rome' }).format(new Date())
  const days = (Date.parse(body.expires) - Date.parse(today)) / 86400000
  if (!(days >= 0 && days <= 365) || new Date(body.expires).toISOString().slice(0,10) !== body.expires) {
    body.expires = new Date(Date.parse(today) + 7 * 86400000).toISOString().slice(0,10)
    missing.push('Validità → fino al ' + itDate(body.expires))
  }
  if (!proposalPhotos(body.title, body.photo).length) missing.push('Foto di copertina')
  else if (input.photo && !body.photo) missing.push('Foto non valida → copertina automatica')
  if (!body.included?.trim()) missing.push('Servizi inclusi')
  if (!body.excluded?.trim()) missing.push('Esclusioni e supplementi')
  return { body, missing }
}

export function confirmSharing(missing: string[]) {
  return !missing.length || window.confirm(
    'Alcuni dettagli mancano o vanno verificati.\n\n• ' + missing.join('\n• ') +
    '\n\nVuoi procedere comunque con la condivisione?')
}
