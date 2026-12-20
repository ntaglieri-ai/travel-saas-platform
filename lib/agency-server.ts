import 'server-only'
import { cache } from 'react'
import { cookies, headers } from 'next/headers'
import { DEFAULT_AGENCY, agencyFromRow } from './agency'
import { getServerSupabase } from './supabase-server'
import { TRIP_TOKEN_COOKIE, isTripToken } from './trip-token'

export const getAgency = cache(async () => {
  if ((await headers()).get('x-vd-shell') === 'neutral') return DEFAULT_AGENCY
  const token = (await cookies()).get(TRIP_TOKEN_COOKIE)?.value
  const db = getServerSupabase()
  if (!db) return DEFAULT_AGENCY
  const { data } = await db.rpc('vd_brand', { p_token: isTripToken(token) ? token : null })
  return agencyFromRow(data)
})
