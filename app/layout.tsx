import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Geist, Instrument_Serif } from 'next/font/google'
import { AgencyProvider } from '@/components/agency-provider'
import { Toaster } from '@/components/ui/sonner'
import { DEFAULT_AGENCY, brandVersion } from '@/lib/agency'
import { getAgency } from '@/lib/agency-server'
import { brandCssVars } from '@/lib/brand-colors'
import './globals.css'

const geist = Geist({ subsets: ['latin'], variable: '--font-geist' })
const instrument = Instrument_Serif({
  subsets: ['latin'],
  weight: '400',
  style: ['normal', 'italic'],
  variable: '--font-instrument',
})

export async function generateMetadata(): Promise<Metadata> {
  const agency = await getAgency()
  const v = brandVersion(agency)
  return {
    title: agency.name === DEFAULT_AGENCY.name ? agency.name : `${agency.name} — Diario di viaggio`,
    description: `Il tuo compagno di viaggio firmato ${agency.name}: itinerario, prenotazioni, luoghi da non perdere e promemoria intelligenti.`,
    applicationName: agency.name,
    generator: 'v0.app',
    appleWebApp: {
      capable: true,
      title: agency.name,
      statusBarStyle: 'black-translucent',
    },
    formatDetection: { telephone: false },
    icons: {
      icon: [
        { url: `/icon-192?v=${v}`, type: 'image/png', sizes: '192x192' },
        { url: `/icon-512?v=${v}`, type: 'image/png', sizes: '512x512' },
      ],
      apple: [{ url: `/apple-icon?v=${v}`, type: 'image/png', sizes: '180x180' }],
    },
  }
}

export async function generateViewport(): Promise<Viewport> {
  const agency = await getAgency()
  return {
    width: 'device-width',
    initialScale: 1,
    maximumScale: 1,
    userScalable: false,
    viewportFit: 'cover',
    colorScheme: 'light',
    themeColor: agency.primaryColor,
  }
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const agency = await getAgency()

  return (
    <html
      lang="it"
      className={`${geist.variable} ${instrument.variable} bg-background`}
      // Inline on <html> so the very first paint already uses the agency colors.
      style={brandCssVars(agency)}
    >
      <head><link rel="manifest" href="/manifest.webmanifest" crossOrigin="use-credentials" /></head>
      <body className="antialiased">
        <AgencyProvider initialAgency={agency}>
          {children}
          <Toaster position="top-center" />
        </AgencyProvider>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
