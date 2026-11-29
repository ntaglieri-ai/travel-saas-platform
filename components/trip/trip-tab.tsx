'use client'

import { Plus } from 'lucide-react'
import { useState } from 'react'
import { TripDateBadge, TripDatesDialog } from '@/components/trip-dates'
import { TimelineCard } from '@/components/trip/timeline-card'
import { TripEmptyState } from '@/components/trip/trip-empty-state'
import { Button } from '@/components/ui/button'
import { tripStore, usePersistentStore } from '@/lib/storage'
import type { ScheduledItem } from '@/lib/trip-data'
import { formatDay, useNow } from '@/lib/time'
import { getTripStatus, type TimelineEntry, type TimelineFilter } from '@/lib/timeline'
import { cn } from '@/lib/utils'

const FILTERS: { id: TimelineFilter; label: string }[] = [
  { id: 'tutti', label: 'Tutti' },
  { id: 'voli', label: 'Voli' },
  { id: 'hotel', label: 'Hotel' },
  { id: 'parcheggi', label: 'Parcheggi' },
  { id: 'prenotazioni', label: 'Prenotazioni' },
]

type TripTabProps = {
  entries: TimelineEntry[]
  onAdd: () => void
  onEdit: (item: ScheduledItem) => void
  onDelete: (item: ScheduledItem) => void
}

export function TripTab({ entries, onAdd, onEdit, onDelete }: TripTabProps) {
  const [filter, setFilter] = useState<TimelineFilter>('tutti')
  const [datesOpen, setDatesOpen] = useState(false)
  const now = useNow()
  const trip = usePersistentStore(tripStore)

  if (entries.length === 0) return <TripEmptyState onAdd={onAdd} />

  const status = now === null ? null : getTripStatus(trip, entries, now)

  const visible = filter === 'tutti' ? entries : entries.filter((entry) => entry.filter === filter)
  const nextKey = now === null ? null : entries.find((entry) => entry.at > now)?.key
  const counts = entries.reduce<Record<string, number>>((acc, entry) => {
    acc[entry.filter] = (acc[entry.filter] ?? 0) + 1
    return acc
  }, {})

  const days = visible.reduce<{ date: string; items: TimelineEntry[] }[]>((groups, entry) => {
    const last = groups[groups.length - 1]
    if (last?.date === entry.date) last.items.push(entry)
    else groups.push({ date: entry.date, items: [entry] })
    return groups
  }, [])

  return (
    <div className="flex flex-col gap-6">
      <div className="rise-in flex flex-col gap-4 pt-2">
        <div className="flex items-end justify-between gap-4">
          <div className="flex flex-col gap-2">
            <p className="text-xs font-medium tracking-[0.24em] text-accent uppercase">
              {status && status.phase !== 'empty' ? status.label : 'Il tuo viaggio'}
            </p>
            <h1 className="font-serif text-5xl leading-none">Itinerario</h1>
          </div>
          <Button onClick={onAdd} size="icon-lg" className="size-11 rounded-full" aria-label="Aggiungi al viaggio">
            <Plus aria-hidden="true" />
          </Button>
        </div>
        <TripDateBadge onEdit={() => setDatesOpen(true)} className="self-start" />
        <TripDatesDialog open={datesOpen} onOpenChange={setDatesOpen} />
      </div>

      <div
        role="group"
        aria-label="Filtra l’itinerario"
        className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]"
      >
        {FILTERS.map(({ id, label }) => {
          const count = id === 'tutti' ? entries.length : (counts[id] ?? 0)
          return (
            <button
              key={id}
              type="button"
              aria-pressed={filter === id}
              onClick={() => setFilter(id)}
              className={cn(
                'shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition-colors',
                filter === id
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'bg-card text-muted-foreground hover:text-foreground',
              )}
            >
              {label}
              <span className="ml-1.5 tabular-nums opacity-60">{count}</span>
            </button>
          )
        })}
      </div>

      {days.length === 0 ? (
        <p className="rounded-2xl border border-dashed bg-card px-6 py-10 text-center text-sm leading-relaxed text-muted-foreground">
          Nessun elemento in questa categoria.
        </p>
      ) : (
        <ol className="flex flex-col gap-8">
          {(days || []).map((day) => (
            <li key={day.date} className="flex flex-col gap-4">
              <h2 className="flex items-baseline gap-3">
                <span className="font-serif text-2xl first-letter:uppercase">{formatDay(day.date)}</span>
                <span className="h-px flex-1 bg-border" aria-hidden="true" />
              </h2>
              <ol className="relative flex flex-col gap-4 before:absolute before:top-8 before:bottom-4 before:left-6 before:w-px before:bg-border">
                {(day?.items || []).map((entry) => (
                  <li key={entry.key}>
                    <TimelineCard
                      entry={entry}
                      isPast={now !== null && entry.at < now}
                      isNext={entry.key === nextKey}
                      onEdit={() => onEdit(entry.item)}
                      onDelete={() => onDelete(entry.item)}
                    />
                  </li>
                ))}
              </ol>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}
