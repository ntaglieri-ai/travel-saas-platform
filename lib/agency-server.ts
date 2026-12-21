import 'server-only'
import { identityId } from './identity'
import { staffContext } from './staff'
import { cache } from 'react'
import { cookies, headers } from 'next/headers'
import { DEFAULT_AGENCY, agencyFromRow } from './agency'
import { getServerSupabase } from './supabase-server'
import { TRIP_TOKEN_COOKIE, isTripToken } from './trip-token'

export const getAgency = cache(async () => {
  const shell = (await headers()).get('x-vd-shell')
  if (shell === 'staff') return (await staffContext())?.agency ?? DEFAULT_AGENCY
  if (shell === 'neutral') return DEFAULT_AGENCY
  const id = identityId(shell)
  if (id) {
    const res = await getServerSupabase()?.rpc('vd_identity', { p_id: id })
    return res?.data ? agencyFromRow({ ...res.data, id }) : DEFAULT_AGENCY
  }
  const token = (await cookies()).get(TRIP_TOKEN_COOKIE)?.value
  if (!isTripToken(token)) return DEFAULT_AGENCY
  const db = getServerSupabase()
  if (!db) return DEFAULT_AGENCY
  const { data, error } = await db.rpc('vd_brand', { p_token: isTripToken(token) ? token : null })
  if (error) return DEFAULT_AGENCY
  return agencyFromRow(data)
})
