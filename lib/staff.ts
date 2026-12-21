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
  const [{ data, error }, role] = await Promise.all([db.rpc('vd_my_agencies'), db.rpc('vd_is_platform_admin')])
  const platform = !role.error && role.data === true
  let choices: Membership[] = error ? [] : (data ?? [])
  let unavailable = Boolean(error)
  // During a rolling upgrade the original RLS permits users to read only their own rows.
  // Never fall back on auth failures or network errors.
  if (error?.code === 'PGRST202') {
    const legacy = await db
      .from('agency_members')
      .select('agency_id,role,agencies(name)')
      .eq('user_id', user.id)
      .returns<{ agency_id: string; role: string; agencies: { name: string } | null }[]>()
    unavailable = Boolean(legacy.error)
    choices = (legacy.data ?? [])
      .filter((m) => m.role === 'owner' || m.role === 'editor')
      .map((m) => ({
        agency_id: m.agency_id,
        role: m.role === 'owner' ? 'agency_admin' : 'operator',
        name: m.agencies?.name ?? 'Agenzia',
      }))
  }
  const selected = (await cookies()).get(STAFF_COOKIE)?.value
  const member =
    choices.find((m) => m.agency_id === selected) ?? (!platform && choices.length === 1 ? choices[0] : null)
  return {
    db,
    user,
    choices,
    member,
    platform,
    unavailable: unavailable || Boolean(role.error && role.error.code !== 'PGRST202'),
  }
})

export const staffContext = cache(async () => {
  const session = await staffSession()
  if (!session?.member) return null
  const { db, member } = session
  const { data } = await db
    .from('agencies')
    .select(AGENCY_COLUMNS + ',desk_profile,desk_portals')
    .eq('id', member.agency_id)
    .single<AgencyRow>()
  if (!data) return null
  return { db, agency: agencyFromRow(data), admin: ['agency_admin', 'platform_admin'].includes(member.role) }
})
