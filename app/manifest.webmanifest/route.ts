import type { MetadataRoute } from 'next'
import { cookies, headers } from 'next/headers'
import { brandVersion } from '@/lib/agency'
import { getAgency } from '@/lib/agency-server'
import { isTripToken, TRIP_TOKEN_COOKIE } from '@/lib/trip-token'

export async function GET() {
  const agency = await getAgency()
  const desk = (await headers()).get('x-vd-client') === 'desk'
  if (desk && !agency.id) return new Response(null, { status: 404 })
  const v = brandVersion(agency) + (agency.id ? '&agenzia=' + agency.id : '')
  const token = (await cookies()).get(TRIP_TOKEN_COOKIE)?.value

  const manifest: MetadataRoute.Manifest = {
    id: desk ? '/dashboard/avvio/' + agency.id : '/viaggio',
    name: desk ? agency.name + ' · Gestionale' : `${agency.name} — Il Mio Viaggio`,
    short_name: agency.name,
    description: desk
      ? 'Gestionale di ' + agency.name
      : `Itinerario, prenotazioni e guida personale del tuo viaggio con ${agency.name}`,
    lang: 'it',
    start_url: desk
      ? '/dashboard/avvio/' + agency.id
      : isTripToken(token) && !(await headers()).get('x-vd-shell')?.includes('-')
        ? '/viaggio'
        : agency.id
          ? '/?agenzia=' + agency.id
          : '/',
    scope: desk ? '/dashboard' : '/',
    display: 'standalone',
    orientation: desk ? 'any' : 'portrait',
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
  return Response.json(manifest, {
    headers: { 'Content-Type': 'application/manifest+json', 'Cache-Control': 'private, no-store' },
  })
}
