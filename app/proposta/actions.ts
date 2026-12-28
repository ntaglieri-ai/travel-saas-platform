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
