'use server'

import { revalidatePath } from 'next/cache'
import { AGENCY_COLUMNS, agencyFromRow, normalizeHex, type Agency, type AgencyRow } from '@/lib/agency'
import { staffContext } from '@/lib/staff'

export type AgencyInput = {
  name: string
  logoUrl: string
  primaryColor: string
  accentColor: string
  emergencyPhone: string
}

export type AgencyField = keyof AgencyInput

export type SaveAgencyResult =
  | { ok: true; agency: Agency }
  | { ok: false; error: string; fieldErrors?: Partial<Record<AgencyField, string>> }

const PHONE_RE = /^\+?[\d\s().-]{4,24}$/

function validate(input: AgencyInput) {
  const fieldErrors: Partial<Record<AgencyField, string>> = {}

  const name = input.name.trim()
  if (!name) fieldErrors.name = 'Inserisci il nome dell’agenzia.'
  else if (name.length > 60) fieldErrors.name = 'Massimo 60 caratteri.'

  const logoUrl = input.logoUrl.trim()
  if (logoUrl) {
    try {
      const url = new URL(logoUrl)
      if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new Error('protocol')
    } catch {
      fieldErrors.logoUrl = 'Inserisci un URL completo, ad esempio https://…/logo.png'
    }
  }

  const primaryColor = normalizeHex(input.primaryColor)
  if (!primaryColor) fieldErrors.primaryColor = 'Usa un colore esadecimale, ad esempio #0F172A.'
  const accentColor = normalizeHex(input.accentColor)
  if (!accentColor) fieldErrors.accentColor = 'Usa un colore esadecimale, ad esempio #D97706.'

  const emergencyPhone = input.emergencyPhone.trim()
  if (emergencyPhone && !PHONE_RE.test(emergencyPhone)) {
    fieldErrors.emergencyPhone = 'Solo cifre, spazi e il prefisso +, ad esempio +39 333 000 0000.'
  }

  return {
    fieldErrors,
    row: {
      name,
      logo_url: logoUrl || null,
      primary_color: primaryColor,
      accent_color: accentColor,
      emergency_phone: emergencyPhone || null,
    },
  }
}

export async function saveAgency(input: AgencyInput, expectedAgency: string): Promise<SaveAgencyResult> {
  const { fieldErrors, row } = validate(input)
  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, error: 'Controlla i campi evidenziati.', fieldErrors }
  }

  const staff = await staffContext()
  if (!staff?.admin || staff.agency.id !== expectedAgency) return { ok: false, error: 'Accesso negato. Ricarica la pagina.' }
  const supabase = staff.db
  const { data, error } = await supabase
    .from('agencies')
    .update(row)
    .eq('id', staff.agency.id)
    .select(AGENCY_COLUMNS)
    .maybeSingle<AgencyRow>()

  if (error) {
    console.error('[agency] Supabase update failed:', error.message)
    return { ok: false, error: `Salvataggio non riuscito: ${error.message}` }
  }
  if (!data) {
    return { ok: false, error: 'Il tuo account non ha i permessi per modificare questa agenzia.' }
  }

  revalidatePath('/', 'layout')
  return { ok: true, agency: agencyFromRow(data) }
}
