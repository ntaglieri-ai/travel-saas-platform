'use client'

import { useState } from 'react'
import { BackBar } from '@/components/explore/back-bar'
import { CategoryPills, categoryFilters, type PoiFilter } from '@/components/explore/category-pills'
import { PoiCard } from '@/components/explore/poi-card'
import { CURATED_POIS, type CuratedPoi } from '@/lib/trip-data'

const FILTERS = categoryFilters(['architettura', 'cibo', 'cultura', 'notte'])

type CuratedViewProps = {
  savedSourceIds: Set<string>
  onBack: () => void
  onSave: (poi: CuratedPoi) => void
  onSchedule: (poi: CuratedPoi) => void
}

export function CuratedView({ savedSourceIds, onBack, onSave, onSchedule }: CuratedViewProps) {
  const [filter, setFilter] = useState<PoiFilter>('tutti')
  const all = CURATED_POIS || []
  const curated = filter === 'tutti' ? all : all.filter((poi) => poi.category === filter)
  const filters = (FILTERS || []).map((option) => ({
    ...option,
    count: option.id === 'tutti' ? all.length : all.filter((poi) => poi.category === option.id).length,
  }))

  return (
    <div className="flex flex-col gap-6">
      <BackBar onBack={onBack} />

      <div className="rise-in flex flex-col gap-2">
        <p className="text-xs font-medium tracking-[0.24em] text-accent uppercase">Chicche locali</p>
        <h1 className="font-serif text-5xl leading-none text-balance">Consigliati da chi ci vive</h1>
        <p className="text-sm leading-relaxed text-muted-foreground text-pretty">
          Indirizzi autentici e trucchi locali: salvali nei tuoi luoghi o fissali direttamente nel viaggio.
        </p>
      </div>

      <CategoryPills filters={filters} value={filter} onChange={setFilter} />

      <ul className="flex flex-col gap-4">
        {(curated || []).map((poi) => (
          <li key={poi.id}>
            <PoiCard
              poi={poi}
              saved={savedSourceIds?.has(poi.id) ?? false}
              onSave={() => onSave(poi)}
              onSchedule={() => onSchedule(poi)}
            />
          </li>
        ))}
      </ul>
    </div>
  )
}
