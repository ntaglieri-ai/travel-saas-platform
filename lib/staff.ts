import 'server-only'
import { cache } from 'react'
import { cookies } from 'next/headers'
import { AGENCY_COLUMNS, agencyFromRow, type AgencyRow } from './agency'
import { createSessionClient } from './supabase-session'

export const STAFF_COOKIE = 'vd_agency'
type Membership = { agency_id: string; role: 'platform_admin' | 'agency_admin' | 'operator'; name: string }

export const staffSession = cache(async () => {
  const db = await createSessionClient()
  const user = db && (await db.auth.getUser()).data.user
  if (!db || !user) return null
  const { data, error } = await db.rpc('vd_my_agencies')
  const choices: Membership[] = error ? [] : data ?? []
  const selected = (await cookies()).get(STAFF_COOKIE)?.value
  const member = choices.find(m => m.agency_id === selected) ?? (choices.length === 1 ? choices[0] : null)
  return { db, user, choices, member, unavailable: Boolean(error) }
})

export const staffContext = cache(async () => {
  const session = await staffSession()
  if (!session?.member) return null
  const { db, member } = session
  const { data } = await db.from('agencies').select(AGENCY_COLUMNS).eq('id', member.agency_id).single<AgencyRow>()
  if (!data) return null
  return { db, agency: agencyFromRow(data), admin: ['agency_admin','platform_admin'].includes(member.role) }
})
