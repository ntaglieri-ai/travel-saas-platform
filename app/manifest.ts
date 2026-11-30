import type { MetadataRoute } from 'next'
import { brandVersion } from '@/lib/agency'
import { getAgency } from '@/lib/agency-server'

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const agency = await getAgency()
  // Icons are served as immutable images, so the URL changes with the colors.
  const v = brandVersion(agency)

  return {
    name: `${agency.name} — Il Mio Viaggio`,
    short_name: agency.name,
    description: `Itinerario, prenotazioni e guida personale del tuo viaggio con ${agency.name}`,
    lang: 'it',
    start_url: '/',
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
