import 'server-only'

import { unstable_cache } from 'next/cache'
import {
  AGENCY_CACHE_TAG,
  AGENCY_COLUMNS,
  AGENCY_ID,
  DEFAULT_AGENCY,
  agencyFromRow,
  type Agency,
  type AgencyRow,
} from '@/lib/agency'
import { getServerSupabase } from '@/lib/supabase-server'

async function fetchAgency(id: string): Promise<Agency> {
  const supabase = getServerSupabase()
  // Thrown, not returned: a fallback must never be cached, or adding the env vars
  // would keep serving the defaults until the cache expires.
  if (!supabase) throw new Error('Supabase is not configured')

  const { data, error } = await supabase.from('agencies').select(AGENCY_COLUMNS).eq('id', id).maybeSingle<AgencyRow>()
  if (error) {
    console.error('[agency] Supabase read failed:', error.message)
    // Throwing keeps a failed read out of the cache; the caller falls back to the defaults.
    throw error
  }
  return agencyFromRow(data)
}

const getCachedAgency = unstable_cache(fetchAgency, ['agency-v1'], {
  tags: [AGENCY_CACHE_TAG],
  // The settings page invalidates on save; this only catches edits made directly in Supabase.
  revalidate: 300,
})

/** The agency row with the luxury defaults filled in. Never throws. */
export async function getAgency(id: string = AGENCY_ID): Promise<Agency> {
  try {
    return await getCachedAgency(id)
  } catch {
    return DEFAULT_AGENCY
  }
}
