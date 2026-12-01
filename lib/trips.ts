/** A trip as the agency staff sees it in /settings. */
export type StaffTrip = {
  id: string
  slug: string
  pinCode: string
  clientName: string
  destination: string
  tagline: string | null
  coverUrl: string | null
  token: string
  createdAt: string
}

export const STAFF_TRIP_COLUMNS =
  'id, slug, pin_code, client_name, destination, tagline, cover_url, access_token, created_at' as const

export type StaffTripRow = {
  id: string
  slug: string
  pin_code: string
  client_name: string
  destination: string
  tagline: string | null
  cover_url: string | null
  access_token: string
  created_at: string
}

export const staffTripFromRow = (row: StaffTripRow): StaffTrip => ({
  id: row.id,
  slug: row.slug,
  pinCode: row.pin_code,
  clientName: row.client_name,
  destination: row.destination,
  tagline: row.tagline,
  coverUrl: row.cover_url,
  token: row.access_token,
  createdAt: row.created_at,
})
