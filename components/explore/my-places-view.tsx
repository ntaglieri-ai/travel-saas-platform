'use client'

import { MapPinPlus } from 'lucide-react'
import { useState } from 'react'
import { BackBar } from '@/components/explore/back-bar'
import { CategoryPills, categoryFilters, type PoiFilter } from '@/components/explore/category-pills'
import { MyPoiCard } from '@/components/explore/my-poi-card'
import { Button } from '@/components/ui/button'
import type { PoiItem } from '@/lib/trip-data'
import { isHamburg, placeName, useTripMeta } from '@/lib/trip-meta'

const FILTERS = categoryFilters(['architettura', 'cibo', 'cultura', 'notte', 'altro'])

type MyPlacesViewProps = {
  pois: PoiItem[]
  onBack: () => void
  onNew: () => void
  onEdit: (poi: PoiItem) => void
  onDelete: (poi: PoiItem) => void
  onToggleVisited: (poi: PoiItem) => void
  onSchedule: (poi: PoiItem) => void
}

export function MyPlacesView({ pois, onBack, onNew, onEdit, onDelete, onToggleVisited, onSchedule }: MyPlacesViewProps) {
  const [filter, setFilter] = useState<PoiFilter>('tutti')
  const meta = useTripMeta()
  const place = placeName(meta)
  const hamburg = isHamburg(meta.destination)
  const all = pois || []
  const visited = all.filter((poi) => poi?.status === 'done').length
  const filtered = (filter === 'tutti' ? [...all] : all.filter((poi) => poi?.category === filter)).sort(
    (a, b) =>
      Number(a.status === 'done') - Number(b.status === 'done') ||
      Number(b.priority === 'alta') - Number(a.priority === 'alta'),
  )
  const filters = (FILTERS || []).map((option) => ({
    ...option,
    count: option.id === 'tutti' ? all.length : all.filter((poi) => poi?.category === option.id).length,
  }))
  const activeLabel = FILTERS.find((option) => option.id === filter)?.label

  return (
    <div className="flex flex-col gap-6">
      <BackBar onBack={onBack} />

      <div className="rise-in flex items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <p className="text-xs font-medium tracking-[0.24em] text-accent uppercase">La tua selezione</p>
          <h1 className="font-serif text-5xl leading-none text-balance">I miei luoghi</h1>
          <p className="text-sm text-muted-foreground tabular-nums">
            {all.length === 0 ? 'Nessun luogo salvato' : `${all.length - visited} da visitare · ${visited} visitati`}
          </p>
        </div>
        <Button className="shrink-0 rounded-full" onClick={onNew}>
          <MapPinPlus aria-hidden="true" />
          Nuovo
        </Button>
      </div>

      <CategoryPills filters={filters} value={filter} onChange={setFilter} />

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-4 rounded-3xl border border-dashed bg-card px-6 py-10 text-center">
          <p className="font-serif text-2xl leading-tight text-balance">
            {all.length === 0 ? 'Ancora nessun luogo' : `Nessun luogo in “${activeLabel}”`}
          </p>
          <p className="max-w-xs text-sm leading-relaxed text-muted-foreground text-pretty">
            {all.length === 0
              ? hamburg
                ? 'Salva i posti che ti hanno consigliato, o scegline uno tra quelli suggeriti da chi vive ad Amburgo.'
                : `Salva i posti che ti hanno consigliato${place ? ` a ${place}` : ''}: li ritrovi qui, anche offline.`
              : 'Prova un’altra categoria o aggiungi un nuovo posto.'}
          </p>
          <Button variant="outline" className="rounded-full" onClick={onNew}>
            <MapPinPlus aria-hidden="true" />
            Aggiungi un luogo
          </Button>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {(filtered || []).map((poi) => (
            <li key={poi.id}>
              <MyPoiCard
                poi={poi}
                onToggleVisited={() => onToggleVisited(poi)}
                onEdit={() => onEdit(poi)}
                onDelete={() => onDelete(poi)}
                onSchedule={() => onSchedule(poi)}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
