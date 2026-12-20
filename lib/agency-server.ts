import 'server-only'
import { cache } from 'react'
import { cookies, headers } from 'next/headers'
import { DEFAULT_AGENCY, agencyFromRow, AGENCY_COLUMNS } from './agency'
import { getServerSupabase } from './supabase-server'
import { TRIP_TOKEN_COOKIE, isTripToken } from './trip-token'

export const getAgency = cache(async () => {
  if ((await headers()).get('x-vd-shell') === 'neutral') return DEFAULT_AGENCY
  const token = (await cookies()).get(TRIP_TOKEN_COOKIE)?.value
  const db = getServerSupabase()
  if (!db) return DEFAULT_AGENCY
  const { data, error } = await db.rpc('vd_brand', { p_token: isTripToken(token) ? token : null })
  if (error?.code === 'PGRST202') {
    // Pre-migration compatibility only for an unambiguous single public brand.
    const { data: rows } = await db.from('agencies').select(AGENCY_COLUMNS).limit(2)
    return rows?.length === 1 ? agencyFromRow(rows[0]) : DEFAULT_AGENCY
  }
  return agencyFromRow(data)
})
