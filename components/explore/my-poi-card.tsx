'use client'

import { ArrowUp, CalendarPlus, Check, Navigation, Pencil, Trash2 } from 'lucide-react'
import { POI_CATEGORIES } from '@/lib/categories'
import { placeName, useTripMeta } from '@/lib/trip-meta'
import type { PoiItem } from '@/lib/trip-data'
import { mapsUrl } from '@/lib/time'
import { cn } from '@/lib/utils'

type MyPoiCardProps = {
  poi: PoiItem
  onToggleVisited: () => void
  onEdit: () => void
  onDelete: () => void
  onSchedule: () => void
}

export function MyPoiCard({ poi, onToggleVisited, onEdit, onDelete, onSchedule }: MyPoiCardProps) {
  const category = POI_CATEGORIES[poi.category] ?? POI_CATEGORIES.cultura
  const visited = poi.status === 'done'
  const place = placeName(useTripMeta())
  const query = [poi.name, poi.area, place].filter(Boolean).join(', ')

  return (
    <article className={cn('flex gap-3 rounded-2xl border bg-card p-4', visited && 'bg-secondary/60')}>
      <button
        type="button"
        onClick={onToggleVisited}
        aria-pressed={visited}
        aria-label={visited ? `Segna ${poi.name} come da visitare` : `Segna ${poi.name} come visitato`}
        className={cn(
          'mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full border-2 transition-colors',
          visited ? 'border-accent bg-accent text-accent-foreground' : 'border-border hover:border-accent',
        )}
      >
        {visited && <Check className="size-4" strokeWidth={3} aria-hidden="true" />}
      </button>

      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 flex-col gap-1">
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-muted-foreground">
              <span className="tracking-[0.14em] uppercase">{category.label}</span>
              {poi.priority === 'alta' && (
                <span className="inline-flex items-center gap-0.5 rounded-full bg-accent/10 px-2 py-0.5 text-accent">
                  <ArrowUp className="size-3" aria-hidden="true" />
                  Priorità alta
                </span>
              )}
            </p>
            <h3 className={cn('text-base font-semibold text-pretty break-words', visited && 'text-muted-foreground line-through')}>
              {poi.name}
            </h3>
            {poi.area && <p className="text-sm text-muted-foreground break-words">{poi.area}</p>}
          </div>
          <div className="-mt-1 -mr-1 flex shrink-0">
            <button
              type="button"
              onClick={onEdit}
              className="rounded-full p-2.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
              aria-label={`Modifica ${poi.name}`}
            >
              <Pencil className="size-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onDelete}
              className="rounded-full p-2.5 text-muted-foreground hover:bg-secondary hover:text-destructive"
              aria-label={`Elimina ${poi.name}`}
            >
              <Trash2 className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {poi.notes && <p className="text-sm leading-relaxed text-pretty break-words">{poi.notes}</p>}

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1">
          <button
            type="button"
            onClick={onSchedule}
            className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors hover:border-foreground/30 active:scale-[0.98]"
          >
            <CalendarPlus className="size-3.5" aria-hidden="true" />
            Aggiungi al viaggio
          </button>
          <a
            href={mapsUrl(query)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-accent underline-offset-4 hover:underline"
          >
            <Navigation className="size-3.5" aria-hidden="true" />
            Google Maps
          </a>
        </div>
      </div>
    </article>
  )
}
