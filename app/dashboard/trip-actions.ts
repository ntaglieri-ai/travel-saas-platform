'use server'

import { randomInt } from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { AGENCY_ID, slugify } from '@/lib/agency'
import { createSessionClient } from '@/lib/supabase-session'
import { DEFAULT_TRIP_COVER } from '@/lib/trip-covers'
import { STAFF_TRIP_COLUMNS, staffTripFromRow, type StaffTrip, type StaffTripRow } from '@/lib/trips'

export type TripInput = {
  clientName: string
  destination: string
  tagline: string
  coverUrl: string
}

export type TripField = keyof TripInput

export type CreateTripResult =
  | { ok: true; trip: StaffTrip }
  | { ok: false; error: string; fieldErrors?: Partial<Record<TripField, string>> }

export type DeleteTripResult = { ok: true } | { ok: false; error: string }

const SLUG_ALPHABET = 'abcdefghijkmnpqrstuvwxyz23456789'
const randomSuffix = (length = 4) =>
  Array.from({ length }, () => SLUG_ALPHABET[randomInt(SLUG_ALPHABET.length)]).join('')

/** `Mario Rossi` + `Parigi (Francia)` → `rossi-parigi-x82a`. */
function buildSlug(clientName: string, destination: string) {
  const surname = slugify(clientName).split('-').filter(Boolean).at(-1) ?? 'cliente'
  const place = slugify(destination.replace(/\(.*?\)/g, '')).split('-').slice(0, 2).join('-') || 'viaggio'
  return `${surname}-${place}-${randomSuffix()}`.slice(0, 60)
}

function validate(input: TripInput) {
  const fieldErrors: Partial<Record<TripField, string>> = {}
  const clientName = input.clientName.trim()
  const destination = input.destination.trim()
  const tagline = input.tagline.trim()
  const coverUrl = input.coverUrl.trim()

  if (!clientName) fieldErrors.clientName = 'Inserisci il nome del cliente.'
  else if (clientName.length > 80) fieldErrors.clientName = 'Massimo 80 caratteri.'

  if (!destination) fieldErrors.destination = 'Inserisci la destinazione.'
  else if (destination.length > 60) fieldErrors.destination = 'Massimo 60 caratteri.'

  if (tagline.length > 120) fieldErrors.tagline = 'Massimo 120 caratteri.'

  if (coverUrl) {
    try {
      if (new URL(coverUrl).protocol !== 'https:') throw new Error('protocol')
    } catch {
      fieldErrors.coverUrl = 'Inserisci un URL https completo, ad esempio https://…/foto.jpg'
    }
  }

  return {
    fieldErrors,
    values: { clientName, destination, tagline: tagline || null, coverUrl: coverUrl || DEFAULT_TRIP_COVER.url },
  }
}

async function staffClient() {
  const supabase = await createSessionClient()
  const user = supabase ? (await supabase.auth.getUser()).data.user : null
  return supabase && user ? supabase : null
}

export async function createTrip(input: TripInput): Promise<CreateTripResult> {
  const { fieldErrors, values } = validate(input)
  if (Object.keys(fieldErrors).length) return { ok: false, error: 'Controlla i campi evidenziati.', fieldErrors }

  const supabase = await staffClient()
  if (!supabase) return { ok: false, error: 'La sessione è scaduta: accedi di nuovo.' }

  // The random suffix makes a clash unlikely; retry a few times if it happens anyway.
  for (let attempt = 0; attempt < 4; attempt++) {
    const { data, error } = await supabase
      .from('trips')
      .insert({
        agency_id: AGENCY_ID,
        slug: buildSlug(values.clientName, values.destination),
        pin_code: String(randomInt(10_000)).padStart(4, '0'),
        client_name: values.clientName,
        destination: values.destination,
        tagline: values.tagline,
        cover_url: values.coverUrl,
      })
      .select(STAFF_TRIP_COLUMNS)
      .single()

    if (!error && data) {
      revalidatePath('/dashboard')
      return { ok: true, trip: staffTripFromRow(data as StaffTripRow) }
    }
    if (error?.code === '23505') continue // unique violation on slug or code
    if (error?.code === '42501') return { ok: false, error: 'Il tuo account non può creare viaggi per questa agenzia.' }
    console.error('[trips] create failed:', error?.message)
    return { ok: false, error: 'Non è stato possibile creare il viaggio. Riprova.' }
  }
  return { ok: false, error: 'Non è stato possibile generare un identificativo unico. Riprova.' }
}

export async function deleteTrip(id: string): Promise<DeleteTripResult> {
  const supabase = await staffClient()
  if (!supabase) return { ok: false, error: 'La sessione è scaduta: accedi di nuovo.' }

  const { data, error } = await supabase.from('trips').delete().eq('id', id).eq('agency_id', AGENCY_ID).select('id')
  if (error) {
    console.error('[trips] delete failed:', error.message)
    return { ok: false, error: 'Non è stato possibile eliminare il viaggio. Riprova.' }
  }
  if (!data?.length) return { ok: false, error: 'Viaggio non trovato, o non hai i permessi per eliminarlo.' }

  revalidatePath('/dashboard')
  return { ok: true }
}
