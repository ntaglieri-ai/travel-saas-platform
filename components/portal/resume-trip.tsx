'use client'

import { ArrowRight } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { placeName, useTripMeta } from '@/lib/trip-meta'
import { readTripToken, TRIP_APP_PATH } from '@/lib/trip-token'

/** A phone that already opened a trip gets a one-tap way back into it. */
export function ResumeTrip() {
  const meta = useTripMeta()
  const [hasTrip, setHasTrip] = useState(false)
  useEffect(() => setHasTrip(Boolean(readTripToken())), [])
  if (!hasTrip) return null

  const place = placeName(meta)
  return (
    <Link
      href={TRIP_APP_PATH}
      className="group flex items-center justify-between gap-3 rounded-2xl bg-accent/10 px-4 py-3.5 transition-colors hover:bg-accent/15"
    >
      <span className="flex min-w-0 flex-col">
        <span className="truncate text-xs font-medium tracking-[0.2em] text-accent uppercase">
          {place ? `Su questo telefono · ${place}` : 'Su questo telefono'}
        </span>
        <span className="truncate font-serif text-xl leading-tight">Continua il tuo viaggio</span>
      </span>
      <ArrowRight className="size-5 shrink-0 text-accent transition-transform group-hover:translate-x-1" aria-hidden="true" />
    </Link>
  )
}
