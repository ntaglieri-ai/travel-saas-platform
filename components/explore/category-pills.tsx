'use client'

import { POI_CATEGORIES } from '@/lib/categories'
import type { PoiCategory } from '@/lib/trip-data'
import { cn } from '@/lib/utils'

export type PoiFilter = 'tutti' | PoiCategory

export function categoryFilters(categories: PoiCategory[]): { id: PoiFilter; label: string }[] {
  return [{ id: 'tutti', label: 'Tutti' }, ...(categories || []).map((id) => ({ id, label: POI_CATEGORIES[id].label }))]
}

type CategoryPillsProps = {
  filters: { id: PoiFilter; label: string; count?: number }[]
  value: PoiFilter
  onChange: (value: PoiFilter) => void
}

export function CategoryPills({ filters, value, onChange }: CategoryPillsProps) {
  return (
    <div
      role="group"
      aria-label="Filtra per categoria"
      className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]"
    >
      {(filters || []).map(({ id, label, count }) => (
        <button
          key={id}
          type="button"
          aria-pressed={value === id}
          onClick={() => onChange(id)}
          className={cn(
            'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-medium transition-colors',
            value === id
              ? 'border-primary bg-primary text-primary-foreground'
              : 'bg-card text-muted-foreground hover:text-foreground',
          )}
        >
          {label}
          {typeof count === 'number' && (
            <span className={cn('tabular-nums', value === id ? 'text-primary-foreground/70' : 'text-muted-foreground/70')}>
              {count}
            </span>
          )}
        </button>
      ))}
    </div>
  )
}
