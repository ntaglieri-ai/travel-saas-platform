'use client'

import { Check } from 'lucide-react'
import { checklistStore, usePersistentStore } from '@/lib/storage'
import { PRE_DEPARTURE_CHECKLIST } from '@/lib/trip-data'
import { cn } from '@/lib/utils'

export function PreDepartureChecklist() {
  const checked = usePersistentStore(checklistStore)
  const done = PRE_DEPARTURE_CHECKLIST.filter((item) => checked[item.id]).length
  const total = PRE_DEPARTURE_CHECKLIST.length

  return (
    <section aria-labelledby="checklist-title" className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="checklist-title" className="font-serif text-3xl leading-none">
          Prima di partire
        </h2>
        <p className="text-sm text-muted-foreground tabular-nums">
          {done} di {total}
        </p>
      </div>

      <div className="h-1 overflow-hidden rounded-full bg-secondary" aria-hidden="true">
        <div className="h-full rounded-full bg-accent transition-all duration-500" style={{ width: `${(done / total) * 100}%` }} />
      </div>

      <ul className="flex flex-col divide-y overflow-hidden rounded-2xl border bg-card">
        {PRE_DEPARTURE_CHECKLIST.map((item) => {
          const isChecked = Boolean(checked[item.id])
          return (
            <li key={item.id}>
              <label className="flex cursor-pointer items-center gap-3 px-4 py-3.5 transition-colors hover:bg-secondary/60">
                <input
                  type="checkbox"
                  className="peer sr-only"
                  checked={isChecked}
                  onChange={() => checklistStore.set((prev) => ({ ...prev, [item.id]: !prev[item.id] }))}
                />
                <span
                  className={cn(
                    'flex size-5 shrink-0 items-center justify-center rounded-md border transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-ring',
                    isChecked && 'border-accent bg-accent text-accent-foreground',
                  )}
                  aria-hidden="true"
                >
                  {isChecked && <Check className="size-3.5" strokeWidth={3} />}
                </span>
                <span className={cn('text-sm text-pretty', isChecked && 'text-muted-foreground line-through')}>
                  {item.label}
                </span>
              </label>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
