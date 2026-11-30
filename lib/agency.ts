/**
 * White-label agency model shared by server and client code.
 * Server-only fetching lives in `lib/agency-server.ts`.
 */

/** Demo agency until Supabase Auth decides which agency a visitor belongs to. */
export const AGENCY_ID = '11111111-1111-1111-1111-111111111111'

/**
 * Demo trip synced by the app (row of `public.trips`, matched by slug within the agency).
 * Overridable per deployment until travellers open their own trip by slug + PIN.
 */
export const TRIP_SLUG = process.env.NEXT_PUBLIC_TRIP_SLUG || 'test-viaggio'

/** Cache tag for every read of the `agencies` row (layout, manifest, icons). */
export const AGENCY_CACHE_TAG = 'agency'

/** The original "luxury editorial" palette: maritime navy and Speicherstadt copper. */
export const LUXURY_DEFAULT_COLORS = {
  primary: '#0F172A',
  accent: '#D97706',
} as const

export type Agency = {
  id: string
  name: string
  logoUrl: string | null
  primaryColor: string
  accentColor: string
  emergencyPhone: string | null
}

export const DEFAULT_AGENCY: Agency = {
  id: AGENCY_ID,
  name: 'Diario di viaggio',
  logoUrl: null,
  primaryColor: LUXURY_DEFAULT_COLORS.primary,
  accentColor: LUXURY_DEFAULT_COLORS.accent,
  emergencyPhone: null,
}

/** Row shape of `public.agencies` (only the columns the app uses). */
export type AgencyRow = {
  id: string
  name: string | null
  logo_url: string | null
  primary_color: string | null
  accent_color: string | null
  emergency_phone: string | null
}

export const AGENCY_COLUMNS = 'id, name, logo_url, primary_color, accent_color, emergency_phone'

const HEX_RE = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i

/** `#abc` / `abc` / `#AABBCC` → `#AABBCC`; anything else → null. */
export function normalizeHex(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const match = HEX_RE.exec(value.trim())
  if (!match) return null
  const digits = match[1].length === 3 ? [...match[1]].map((d) => d + d).join('') : match[1]
  return `#${digits.toUpperCase()}`
}

const cleanText = (value: unknown) => (typeof value === 'string' && value.trim() ? value.trim() : null)

export function agencyFromRow(row: Partial<AgencyRow> | null | undefined): Agency {
  if (!row) return DEFAULT_AGENCY
  return {
    id: cleanText(row.id) ?? DEFAULT_AGENCY.id,
    name: cleanText(row.name) ?? DEFAULT_AGENCY.name,
    logoUrl: cleanText(row.logo_url),
    primaryColor: normalizeHex(row.primary_color) ?? DEFAULT_AGENCY.primaryColor,
    accentColor: normalizeHex(row.accent_color) ?? DEFAULT_AGENCY.accentColor,
    emergencyPhone: cleanText(row.emergency_phone),
  }
}

/** Short, stable token that changes whenever the brand colors change (cache-busts icon URLs). */
export function brandVersion(agency: Pick<Agency, 'primaryColor' | 'accentColor'>) {
  return `${agency.primaryColor}${agency.accentColor}`.replace(/#/g, '').toLowerCase()
}

/** `tel:` href from a human-formatted number ("+39 333 000 0000" → "tel:+393330000000"). */
export function telHref(phone: string) {
  return `tel:${phone.replace(/[^\d+]/g, '')}`
}

/** File-name friendly slug ("Atelier Viaggi Demo" → "atelier-viaggi-demo"). */
export function slugify(value: string) {
  return (
    value
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'viaggio'
  )
}
