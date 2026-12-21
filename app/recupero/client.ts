'use client'
import { createClient } from '@supabase/supabase-js'

// Keep recovery separate from any staff session already open on this device.
export function recoveryClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) throw new Error('Configurazione assente')
  return createClient(url, key, {
    auth: {
      flowType: 'implicit',
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
      storageKey: 'vd-password-recovery',
    },
  }).auth
}
