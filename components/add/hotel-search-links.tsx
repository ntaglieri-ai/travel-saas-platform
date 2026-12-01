'use client'

import { ExternalLink, Search } from 'lucide-react'
import { tripStore, usePersistentStore } from '@/lib/storage'
import { placeName, useTripMeta } from '@/lib/trip-meta'
import { formatTripRange } from '@/lib/time'

export function HotelSearchLinks() {
  const trip = usePersistentStore(tripStore)
  const place = placeName(useTripMeta())
  const hasDates = Boolean(trip.start && trip.end)

  const booking = new URL('https://www.booking.com/searchresults.it.html')
  if (place) booking.searchParams.set('ss', place)
  if (hasDates) {
    booking.searchParams.set('checkin', trip.start)
    booking.searchParams.set('checkout', trip.end)
  }
  const google = `https://www.google.com/travel/hotels${place ? `/${encodeURIComponent(place)}` : ''}`

  const links = [
    { label: 'Booking', href: booking.toString() },
    { label: 'Google Hotels', href: google },
  ]

  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-secondary px-4 py-3.5">
      <p className="flex items-center gap-2 text-sm">
        <Search className="size-4 shrink-0 text-accent" aria-hidden="true" />
        <span className="min-w-0">
          <span className="font-medium">{place ? `Cerca un hotel a ${place}` : 'Cerca un hotel'}</span>
          <span className="text-muted-foreground">
            {hasDates ? ` · ${formatTripRange(trip.start, trip.end)}` : ' · imposta le date per filtrare'}
          </span>
        </span>
      </p>
      <div className="flex gap-2">
        {links.map(({ label, href }) => (
          <a
            key={label}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-1 items-center justify-center gap-1.5 rounded-full border bg-card px-3 py-2 text-sm font-medium transition-colors hover:border-accent hover:text-accent"
          >
            {label}
            <ExternalLink className="size-3.5" aria-hidden="true" />
            <span className="sr-only">(si apre in una nuova scheda)</span>
          </a>
        ))}
      </div>
    </div>
  )
}
