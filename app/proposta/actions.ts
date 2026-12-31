'use server'
import { staffContext } from '@/lib/staff'
import { getServerSupabase } from '@/lib/supabase-server'
import type { Proposal } from './card'

export async function publish(agency: string, request: string, body: Proposal | null) {
  const s = await staffContext()
  if (!s || s.agency.id !== agency) return { error: true }
  if (body?.confirmation) {
    const { error } = await s.db.from('vd_pending_replies').select('request_id').eq('agency_id', agency).limit(1)
    if (error) return { error: true }
  }
  const { data, error } = await s.db.rpc('vd_publish_proposal', {
    p_agency: agency,
    p_request: request,
    p_body: body,
  })
  return error ? { error: true } : { token: data as string | null }
}
export async function readProposal(token: string): Promise<Proposal | null> {
  if (!/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(token)) return null
  const response = await getServerSupabase()?.rpc('vd_read_proposal', { p_token: token })
  if (!response || response.error) throw new Error('Servizio non disponibile')
  return response.data
}

export async function replyProposal(token: string, decision: string, message: string) {
  if (!/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(token) ||
      !['accepted', 'changes'].includes(decision) || typeof message !== 'string' ||
      message.length > 1200 || (decision === 'changes' && !message.trim())) return false
  const result = await getServerSupabase()?.rpc('vd_reply_proposal', {
    p_token: token, p_decision: decision, p_message: message.trim(),
  })
  if (!result || result.error) throw new Error('Servizio non disponibile')
  return result.data === true
}

// A Home draft has its own IDs, reused if a connection drops during submission.
export async function createProposal(agency: string, requestId: string, recipient: {
  id: string; existing: boolean; name: string; phone: string; email: string
}, body: Proposal) {
  const s = await staffContext()
  if (!s || s.agency.id !== agency) return { error: 'Sessione cambiata. Riapri la Home.' }
  const uuid = /^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Rome' }).format(new Date())
  if (!uuid.test(requestId) || !uuid.test(recipient.id) ||
      !body.title.trim() || body.title.length > 150 || !body.program.trim() ||
      !Number.isInteger(body.people) || body.people < 1 || body.people > 999 ||
      !Number.isFinite(body.amount) || body.amount <= 0 || body.amount > 99999999.99 ||
      Math.abs(body.amount * 100 - Math.round(body.amount * 100)) > 0.00001 ||
      !/^\d{4}-\d{2}-\d{2}$/.test(body.expires) || body.expires < today ||
      !Number.isFinite(Date.parse(body.expires)) || Date.parse(body.expires) > Date.parse(today) + 365 * 86400000 ||
      JSON.stringify(body).length > 23000)
    return { error: 'Controlla titolo, programma, partecipanti, totale e validità della proposta.' }
  const { db } = s
  const id = recipient.id
  if (!recipient.existing) {
    const name = recipient.name.trim(), email = recipient.email.trim(), phone = recipient.phone.trim()
    if (!name || name.length > 80 || (!email && !phone) || phone.length > 40 || email.length > 254 ||
        (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)))
      return { error: 'Indica nome e almeno un recapito valido.' }
    const result = await db.from('vd_clients').insert({id, agency_id: agency, name, email: email || null, phone: phone || null})
    if (result.error && result.error.code !== '23505') return { error: 'Impossibile salvare il cliente.' }
  }
  const { data: client } = await db.from('vd_clients').select('name,phone,email').eq('agency_id', agency).eq('id', id).single()
  if (!client || (!recipient.existing && (client.name !== recipient.name.trim() ||
      (client.phone ?? '') !== recipient.phone.trim() || (client.email ?? '') !== recipient.email.trim())))
    return { error: 'Verifica il destinatario nel CRM prima di riprovare.' }
  const row = { id: requestId, agency_id: agency, client_id: id, subject: body.title.trim(),
    people: body.people, amount: body.amount, status: 'Preventivo' }
  const created = await db.from('vd_requests').insert(row)
  if (created.error) {
    if (created.error.code !== '23505') return { error: 'Impossibile salvare la pratica. Riprova.' }
    const { data: previous } = await db.from('vd_requests').select('id').match(row).maybeSingle()
    if (!previous) return { error: 'La pratica è cambiata. Aprila nel CRM proposte.' }
    const { data: saved, error } = await db.from('vd_proposals').select('token,body')
      .eq('agency_id',agency).eq('request_id',requestId).maybeSingle()
    if (!error && saved && Object.entries(saved.body).every(([key, value]) => body[key as keyof Proposal] === value))
      return { token: saved.token as string, client }
    return { error: 'Pratica già salvata. Verifica la proposta nel CRM prima di riprovare.' }
  }
  const published = await publish(agency, requestId, body)
  if (!published.token) return { error: 'Pratica salvata. Apri il CRM proposte per completare la condivisione.' }
  return { token: published.token, client }
}
