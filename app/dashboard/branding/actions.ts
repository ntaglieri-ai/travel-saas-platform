'use server'

import { profileFields, portalFields, secureUrl, waLink } from '@/lib/desk'
import { revalidatePath } from 'next/cache'
import { AGENCY_COLUMNS, agencyFromRow, normalizeHex, type Agency, type AgencyRow } from '@/lib/agency'
import { staffContext } from '@/lib/staff'

export type AgencyInput = Record<keyof typeof profileFields | keyof typeof portalFields, string> & {
  name: string
  logoUrl: string
  primaryColor: string
  accentColor: string
  emergencyPhone: string
}

export type AgencyField = keyof AgencyInput

export type SaveAgencyResult =
  { ok: true; agency: Agency } | { ok: false; error: string; fieldErrors?: Partial<Record<AgencyField, string>> }

const PHONE_RE = /^\+?[\d\s().-]{4,24}$/

function validate(input: AgencyInput) {
  const fieldErrors: Partial<Record<AgencyField, string>> = {}

  const name = input.name.trim()
  if (!name) fieldErrors.name = 'Inserisci il nome dell’agenzia.'
  else if (name.length > 80) fieldErrors.name = 'Massimo 80 caratteri.'

  const logoUrl = input.logoUrl.trim()
  const desk_profile: Record<string, string> = {},
    desk_portals: Record<string, string> = {}
  for (const key of Object.keys(profileFields) as (keyof typeof profileFields)[]) {
    const value = input[key]?.trim() || ''
    if (value.length > 350) fieldErrors[key] = 'Massimo 350 caratteri.'
    if (value && ['facebook', 'website'].includes(key) && !secureUrl(value))
      fieldErrors[key] = 'Inserisci un indirizzo HTTPS valido.'
    if (key === 'email' && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
      fieldErrors[key] = 'Email non valida.'
    if (key === 'whatsapp' && value && !waLink(value, ''))
      fieldErrors[key] = 'Verifica numero e prefisso internazionale.'
    if (key === 'instagram' && value && !/^@?[a-zA-Z0-9._]{1,30}$/.test(value))
      fieldErrors[key] = 'Inserisci solo il nome del profilo.'
    desk_profile[key] = value
  }
  for (const key of Object.keys(portalFields) as (keyof typeof portalFields)[]) {
    const value = input[key]?.trim() || ''
    if (value && (!secureUrl(value) || value.length > 1500))
      fieldErrors[key] = 'Usa un URL HTTPS senza credenziali.'
    desk_portals[key] = value
  }
  if (logoUrl.startsWith('data:')) {
    if (logoUrl.length > 480000 || !/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/]+=*$/.test(logoUrl))
      fieldErrors.logoUrl = 'Logo non valido o troppo grande.'
  } else if (logoUrl) {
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
      desk_profile,
      desk_portals,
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
  if (!staff?.admin || staff.agency.id !== expectedAgency)
    return { ok: false, error: 'Accesso negato. Ricarica la pagina.' }
  const supabase = staff.db
  const { data, error } = await supabase
    .from('agencies')
    .update(row)
    .eq('id', staff.agency.id)
    .select(AGENCY_COLUMNS + ',desk_profile,desk_portals')
    .maybeSingle<AgencyRow>()

  if (error) {
    console.error('[agency] Supabase update failed:', error.message)
    return { ok: false, error: 'Salvataggio non riuscito. Riprova.' }
  }
  if (!data) {
    return { ok: false, error: 'Il tuo account non ha i permessi per modificare questa agenzia.' }
  }

  revalidatePath('/', 'layout')
  return { ok: true, agency: agencyFromRow(data) }
}
