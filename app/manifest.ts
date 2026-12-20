import type { MetadataRoute } from 'next'
import { cookies } from 'next/headers'
import { brandVersion } from '@/lib/agency'
import { getAgency } from '@/lib/agency-server'
import { isTripToken, TRIP_TOKEN_COOKIE } from '@/lib/trip-token'

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const agency = await getAgency()
  const v = brandVersion(agency)
  const token = (await cookies()).get(TRIP_TOKEN_COOKIE)?.value

  return {
    name: `${agency.name} — Il Mio Viaggio`,
    short_name: agency.name,
    description: `Itinerario, prenotazioni e guida personale del tuo viaggio con ${agency.name}`,
    lang: 'it',
    start_url: isTripToken(token) ? '/viaggio' : '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: agency.primaryColor,
    theme_color: agency.primaryColor,
    categories: ['travel', 'lifestyle'],
    icons: [
      { src: `/icon-192?v=${v}`, sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: `/icon-512?v=${v}`, sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: `/icon-192?v=${v}`, sizes: '192x192', type: 'image/png', purpose: 'maskable' },
      { src: `/icon-512?v=${v}`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
