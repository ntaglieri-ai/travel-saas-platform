import 'server-only'

import { createClient, type SupabaseClient } from '@supabase/supabase-js'

let client: SupabaseClient | null | undefined

/** Stateless Supabase client for server code (layout, manifest, icons, server actions). */
export function getServerSupabase() {
  if (client !== undefined) return client
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  client =
    url && key && !key.startsWith('INSERISCI')
      ? createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
      : null
  return client
}
