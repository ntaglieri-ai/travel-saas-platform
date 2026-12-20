import 'server-only'

import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

export function supabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  return url && key && !key.startsWith('INSERISCI') ? { url, key } : null
}

/**
 * Supabase client bound to the visitor's auth cookies, for pages and server actions that act
 * as the signed-in user (RLS sees `auth.uid()`). Returns null when Supabase is not configured.
 */
export async function createSessionClient() {
  const env = supabaseEnv()
  if (!env) return null
  const cookieStore = await cookies()

  return createServerClient(env.url, env.key, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (toSet) => {
        try {
          for (const { name, value, options } of toSet) cookieStore.set(name, value, options)
        } catch {
          // Called from a Server Component, where cookies are read-only; proxy.ts refreshes them.
        }
      },
    },
  })
}

/** Only same-site paths, so `?next=` cannot send people to another domain after login. */
export function safeNextPath(value: unknown, fallback = '/dashboard') {
  return typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') && !/[\\\x00-\x1f]/.test(value) ? value : fallback
}
