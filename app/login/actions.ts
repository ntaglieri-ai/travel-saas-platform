'use server'

import { STAFF_COOKIE } from '@/lib/staff'
import { matisMembership } from '@/lib/matis'
import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { createSessionClient, safeNextPath } from '@/lib/supabase-session'

export type AuthState = {
  error?: string
  notice?: string
  email?: string
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function readCredentials(formData: FormData) {
  const email = String(formData.get('email') ?? '')
    .trim()
    .toLowerCase()
  const password = String(formData.get('password') ?? '')
  const next = safeNextPath(formData.get('next'))
  if (!EMAIL_RE.test(email)) return { email, next, error: 'Inserisci un indirizzo email valido.' }
  if (password.length < 8) return { email, next, error: 'La password deve avere almeno 8 caratteri.' }
  return { email, password, next }
}

const translate = (message: string) => {
  if (/invalid login credentials/i.test(message)) return 'Email o password non corretti.'
  if (/email not confirmed/i.test(message))
    return 'Conferma prima l’indirizzo email con il link che ti abbiamo inviato.'
  if (/already registered/i.test(message)) return 'Esiste già un account con questa email: accedi.'
  if (/rate limit/i.test(message)) return 'Troppi tentativi ravvicinati. Riprova tra qualche minuto.'
  return message
}

export async function signIn(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const input = readCredentials(formData)
  if (input.error || !input.password) return { error: input.error, email: input.email }

  const supabase = await createSessionClient()
  if (!supabase) return { error: 'Servizio non disponibile.', email: input.email }

  const { error } = await supabase.auth.signInWithPassword({ email: input.email, password: input.password })
  if (error) return { error: translate(error.message), email: input.email }
  const { data, error: lookupError } = await supabase.rpc('vd_my_agencies')
  ;(await cookies()).delete(STAFF_COOKIE)
  if (lookupError || !matisMembership(data ?? [])) {
    await supabase.auth.signOut({ scope: 'local' })
    return {
      error: lookupError ? 'Servizio temporaneamente non disponibile. Riprova.' : 'Accesso a Matis Travel non disponibile per questo account.',
      email: input.email,
    }
  }
  redirect('/dashboard')
}

export async function signUp(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const input = readCredentials(formData)
  if (input.error || !input.password) return { error: input.error, email: input.email }

  const supabase = await createSessionClient()
  if (!supabase) return { error: 'Servizio non disponibile.', email: input.email }

  const requestHeaders = await headers()
  const origin =
    requestHeaders.get('origin') ??
    `${requestHeaders.get('x-forwarded-proto') ?? 'https'}://${requestHeaders.get('host')}`

  const { data, error } = await supabase.auth.signUp({
    email: input.email,
    password: input.password,
    options: { emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(input.next)}` },
  })
  if (error) return { error: translate(error.message), email: input.email }

  // With email confirmation off Supabase signs the user in straight away.
  if (data.session) redirect(input.next)
  return {
    email: input.email,
    notice: 'Account creato. Apri il link che ti abbiamo inviato per email per confermarlo, poi accedi.',
  }
}

export async function signOut() {
  const supabase = await createSessionClient()
  await supabase?.auth.signOut()
  ;(await cookies()).delete(STAFF_COOKIE)
  redirect('/matis')
}
