import type { MetadataRoute } from 'next'
import { cookies } from 'next/headers'
import { brandVersion } from '@/lib/agency'
import { getAgency } from '@/lib/agency-server'
import { isTripToken, TRIP_TOKEN_COOKIE, tripLinkPath } from '@/lib/trip-token'

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const agency = await getAgency()
  // Icons are served as immutable images, so the URL changes with the colors.
  const v = brandVersion(agency)
  // On iOS the installed app has its own cookie jar: opening it on the trip link restores the code.
  const token = (await cookies()).get(TRIP_TOKEN_COOKIE)?.value

  return {
    name: `${agency.name} — Il Mio Viaggio`,
    short_name: agency.name,
    description: `Itinerario, prenotazioni e guida personale del tuo viaggio con ${agency.name}`,
    lang: 'it',
    start_url: isTripToken(token) ? tripLinkPath(token) : '/',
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
