'use client'

import { BookmarkCheck, BookmarkPlus, CalendarPlus, Lightbulb, Navigation } from 'lucide-react'
import { POI_CATEGORIES } from '@/lib/categories'
import type { CuratedPoi } from '@/lib/trip-data'
import { mapsUrl } from '@/lib/time'
import { cn } from '@/lib/utils'

type PoiCardProps = {
  poi: CuratedPoi
  saved: boolean
  onSave: () => void
  onSchedule: () => void
}

export function PoiCard({ poi, saved, onSave, onSchedule }: PoiCardProps) {
  const { label, icon: Icon } = POI_CATEGORIES[poi.category]

  return (
    <article className="flex flex-col gap-4 rounded-2xl border bg-card p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <div className="flex flex-col gap-1.5">
        <p className="flex items-center gap-1.5 text-xs font-medium tracking-[0.14em] text-muted-foreground uppercase">
          <Icon className="size-3.5 text-accent" aria-hidden="true" />
          {label} · {poi.area}
        </p>
        <h3 className="font-serif text-2xl leading-tight text-balance">{poi.name}</h3>
      </div>

      <p className="text-sm leading-relaxed text-pretty">{poi.description}</p>

      <p className="flex gap-2.5 rounded-xl bg-secondary p-3 text-sm leading-relaxed text-pretty">
        <Lightbulb className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden="true" />
        <span>
          <span className="font-medium">Consiglio: </span>
          {poi.tip}
        </span>
      </p>

      <div className="grid grid-cols-2 gap-2 border-t pt-4">
        <button
          type="button"
          onClick={onSave}
          disabled={saved}
          className={cn(
            'inline-flex items-center justify-center gap-1.5 rounded-full border px-3 py-2.5 text-sm font-medium transition-colors',
            saved ? 'border-accent/40 text-accent' : 'hover:border-foreground/30 active:scale-[0.98]',
          )}
        >
          {saved ? (
            <BookmarkCheck className="size-4" aria-hidden="true" />
          ) : (
            <BookmarkPlus className="size-4" aria-hidden="true" />
          )}
          {saved ? 'Salvato' : 'Salva nei miei'}
        </button>
        <button
          type="button"
          onClick={onSchedule}
          aria-label={`Aggiungi ${poi.name} al viaggio`}
          className="inline-flex items-center justify-center gap-1.5 rounded-full border px-3 py-2.5 text-sm font-medium transition-colors hover:border-foreground/30 active:scale-[0.98]"
        >
          <CalendarPlus className="size-4" aria-hidden="true" />
          Al viaggio
        </button>
        <a
          href={mapsUrl(poi.address)}
          target="_blank"
          rel="noopener noreferrer"
          className="col-span-2 inline-flex items-center justify-center gap-1.5 rounded-full bg-primary px-3 py-2.5 text-sm font-medium text-primary-foreground active:scale-[0.98]"
        >
          <Navigation className="size-4" aria-hidden="true" />
          Apri in Google Maps
        </a>
      </div>
    </article>
  )
}
