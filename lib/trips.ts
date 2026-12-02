/** A trip as the agency staff sees it in /dashboard. */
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
  /** Dates the traveller set in the app (`YYYY-MM-DD`), empty until then. */
  start: string
  end: string
}

export const STAFF_TRIP_COLUMNS =
  'id, slug, pin_code, client_name, destination, tagline, cover_url, access_token, created_at, trip:data->trip' as const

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
  trip?: { start?: unknown; end?: unknown } | null
}

const dateOf = (value: unknown) => (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : '')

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
  start: dateOf(row.trip?.start),
  end: dateOf(row.trip?.end),
})

export type TripStatus = 'upcoming' | 'ongoing' | 'past' | 'unplanned'

/** Where a trip stands today; `today` is `YYYY-MM-DD`. */
export function tripStatus(trip: Pick<StaffTrip, 'start' | 'end'>, today: string): TripStatus {
  if (!trip.start || !trip.end) return 'unplanned'
  if (trip.end < today) return 'past'
  if (trip.start > today) return 'upcoming'
  return 'ongoing'
}

export const TRIP_STATUS_LABEL: Record<TripStatus, string> = {
  upcoming: 'In partenza',
  ongoing: 'In corso',
  past: 'Concluso',
  unplanned: 'Date da definire',
}
