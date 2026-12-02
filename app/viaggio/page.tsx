import type { Metadata } from 'next'
import { TravelApp } from '@/components/travel-app'

export const metadata: Metadata = {
  robots: { index: false, follow: false },
}

/** The traveller's app. The proxy only lets in phones that opened a trip link or code. */
export default function TripPage() {
  return <TravelApp />
}
