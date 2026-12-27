'use server'
import { staffContext } from '@/lib/staff'
import { getServerSupabase } from '@/lib/supabase-server'
import type { Proposal } from './card'

export async function publish(agency: string, request: string, body: Proposal | null) {
  const s = await staffContext()
  if (!s || s.agency.id !== agency) return { error: true }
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
