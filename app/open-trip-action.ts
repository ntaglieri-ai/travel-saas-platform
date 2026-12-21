'use server'
import { setTripCookie } from '@/lib/trip-session'

import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getServerSupabase } from '@/lib/supabase-server'
import { isTripToken, TRIP_APP_PATH } from '@/lib/trip-token'

export type OpenTripState = {
  error?: string
  code?: string
}

type OpenResult = { status: 'ok'; token: string } | { status: 'invalid'; attemptsLeft?: number } | { status: 'locked'; retryAfter: number }

const minutes = (seconds: number) => Math.max(1, Math.ceil(seconds / 60))

/** A pasted trip link (or its bare code) opens the trip directly. */
function tokenFromInput(value: string) {
  const match = value.match(/(?:viaggio=)?([0-9a-f]{32})(?![0-9a-f])/i)
  const token = match?.[1].toLowerCase()
  return isTripToken(token) ? token : null
}

async function openWithToken(token: string): Promise<never> {
  const forwarded = (await headers()).get('x-forwarded-proto')
  setTripCookie({ cookies: await cookies() }, token, forwarded ? forwarded === 'https' : process.env.NODE_ENV === 'production')
  redirect(TRIP_APP_PATH)
}

export async function openTrip(_prev: OpenTripState, formData: FormData): Promise<OpenTripState> {
  const code = String(formData.get('code') ?? '').trim()
  const pin = String(formData.get('pin') ?? '').replace(/\s/g, '')

  const supabase = getServerSupabase()
  if (!supabase) return { code, error: 'Il servizio non è disponibile in questo momento. Riprova più tardi.' }

  const pastedToken = tokenFromInput(code)
  if (pastedToken) {
    const { data, error } = await supabase.rpc('get_trip_bundle_by_token', { p_token: pastedToken })
    if (error || !data) return { code, error: 'Questo link non corrisponde a nessun viaggio. Controlla di averlo copiato per intero.' }
    return openWithToken(pastedToken)
  }

  if (!code) return { code, error: 'Inserisci il codice viaggio che ti ha dato l’agenzia.' }
  if (!/^\d{4}$/.test(pin)) return { code, error: 'Il PIN è di 4 cifre.' }

  const { data, error } = await supabase.rpc('open_trip_by_code', { p_slug: code, p_pin: pin })
  if (error || !data) {
    console.error('[portal] open_trip_by_code failed:', error?.message)
    return { code, error: 'Non è stato possibile verificare il codice. Riprova tra poco.' }
  }

  const result = data as OpenResult
  if (result.status === 'ok' && isTripToken(result.token)) return openWithToken(result.token)
  if (result.status === 'locked') {
    return { code, error: `Troppi tentativi con questo codice. Riprova tra ${minutes(result.retryAfter)} minuti.` }
  }
  const left = result.status === 'invalid' ? result.attemptsLeft : undefined
  return {
    code,
    error:
      left && left < 5
        ? `Codice o PIN non corretti. ${left === 1 ? 'Ultimo tentativo' : `Ancora ${left} tentativi`} prima di un blocco di 15 minuti.`
        : 'Codice o PIN non corretti.',
  }
}
