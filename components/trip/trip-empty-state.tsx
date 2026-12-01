'use client'

import { BedDouble, CalendarRange, Plane, Plus, SquareParking, Ticket } from 'lucide-react'
import Image from 'next/image'
import { useState } from 'react'
import { useAgency } from '@/components/agency-provider'
import { TripDateBadge, TripDatesDialog } from '@/components/trip-dates'
import { Button } from '@/components/ui/button'
import { DEFAULT_AGENCY } from '@/lib/agency'
import { tripStore, usePersistentStore } from '@/lib/storage'
import { tripCover, tripTagline, tripTitle, useTripMeta } from '@/lib/trip-meta'
import { cn } from '@/lib/utils'

const HINTS = [
  { icon: Plane, label: 'Voli e treni' },
  { icon: BedDouble, label: 'Hotel' },
  { icon: SquareParking, label: 'Parcheggi' },
  { icon: Ticket, label: 'Prenotazioni' },
]

export function TripEmptyState({ onAdd }: { onAdd: () => void }) {
  const trip = usePersistentStore(tripStore)
  const agency = useAgency()
  const meta = useTripMeta()
  const cover = tripCover(meta)
  const title = tripTitle(meta)
  const [datesOpen, setDatesOpen] = useState(false)
  const hasDates = Boolean(trip.start && trip.end)

  return (
    <section className="rise-in flex flex-col overflow-hidden rounded-3xl border bg-card">
      <div className="relative aspect-[4/3] w-full bg-primary">
        <Image
          key={cover.url}
          src={cover.url}
          alt={cover.alt}
          fill
          priority
          sizes="(min-width: 672px) 640px, 100vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-card via-card/10 to-transparent" aria-hidden="true" />
      </div>

      <div className="relative -mt-12 flex flex-col items-center gap-6 px-6 pb-10 text-center">
        <div className="flex flex-col items-center gap-3">
          <h1
            className={cn(
              'font-serif leading-none tracking-tight text-balance',
              title.length > 14 ? 'text-5xl' : 'text-6xl',
            )}
          >
            {title}
          </h1>
          <p className="max-w-xs font-serif text-lg leading-snug text-muted-foreground italic text-balance">
            {tripTagline(meta)}
          </p>
          {agency.name !== DEFAULT_AGENCY.name && (
            <p className="text-[11px] font-medium tracking-[0.24em] text-accent uppercase">Un viaggio {agency.name}</p>
          )}
        </div>

        {hasDates ? (
          <TripDateBadge onEdit={() => setDatesOpen(true)} />
        ) : (
          <Button
            onClick={() => setDatesOpen(true)}
            size="lg"
            className="h-12 w-full max-w-xs rounded-full text-base"
          >
            <CalendarRange aria-hidden="true" />
            Seleziona le date del viaggio
          </Button>
        )}

        <p className="max-w-sm text-sm leading-relaxed text-muted-foreground text-pretty">
          Inserisci voli, hotel, parcheggi e prenotazioni: li ordiniamo per data e ora, con codici a portata di tocco e
          indicazioni su Google Maps.
        </p>

        <ul className="flex flex-wrap justify-center gap-2" aria-label="Cosa puoi inserire">
          {HINTS.map(({ icon: Icon, label }) => (
            <li
              key={label}
              className="flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1.5 text-xs font-medium text-muted-foreground"
            >
              <Icon className="size-3.5 text-accent" aria-hidden="true" />
              {label}
            </li>
          ))}
        </ul>

        {hasDates && (
          <Button onClick={onAdd} size="lg" className="h-12 w-full max-w-xs rounded-full text-base">
            <Plus aria-hidden="true" />
            Inserisci Dettagli Viaggio
          </Button>
        )}
      </div>

      <TripDatesDialog open={datesOpen} onOpenChange={setDatesOpen} />
    </section>
  )
}
