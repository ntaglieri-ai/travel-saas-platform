'use client'

import { Bell, Compass, Luggage, Plus, type LucideIcon } from 'lucide-react'
import { useNow } from '@/lib/time'
import { dueReminders, type TimelineEntry } from '@/lib/timeline'
import { cn } from '@/lib/utils'

export type Tab = 'viaggio' | 'aggiungi' | 'esplora' | 'avvisi'

const TABS: { id: Tab; label: string; icon: LucideIcon }[] = [
  { id: 'viaggio', label: 'Viaggio', icon: Luggage },
  { id: 'aggiungi', label: 'Aggiungi', icon: Plus },
  { id: 'esplora', label: 'Esplora', icon: Compass },
  { id: 'avvisi', label: 'Avvisi', icon: Bell },
]

type BottomNavProps = {
  tab: Tab
  onChange: (tab: Tab) => void
  entries: TimelineEntry[]
}

export function BottomNav({ tab, onChange, entries }: BottomNavProps) {
  const now = useNow()
  const alertCount = now === null ? 0 : dueReminders(entries, now).length

  return (
    <nav
      aria-label="Sezioni principali"
      className="fixed inset-x-0 bottom-0 z-30 border-t bg-card/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg"
    >
      <ul className="mx-auto flex max-w-2xl items-stretch justify-around px-2">
        {TABS.map(({ id, label, icon: Icon }) => {
          const active = tab === id
          const isAdd = id === 'aggiungi'
          return (
            <li key={id} className="flex-1">
              <button
                type="button"
                onClick={() => onChange(id)}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'relative flex w-full flex-col items-center gap-1 py-2.5 text-xs font-medium transition-colors',
                  active ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {!isAdd && (
                  <span
                    className={cn(
                      'absolute top-0 h-0.5 rounded-full bg-accent transition-all duration-300',
                      active ? 'w-8 opacity-100' : 'w-0 opacity-0',
                    )}
                    aria-hidden="true"
                  />
                )}
                <span
                  className={cn(
                    'relative flex h-7 items-center justify-center',
                    isAdd &&
                      cn(
                        'size-7 rounded-full transition-colors',
                        active ? 'bg-accent text-accent-foreground' : 'bg-primary text-primary-foreground',
                      ),
                  )}
                >
                  <Icon
                    className={cn(isAdd ? 'size-4' : 'size-5')}
                    strokeWidth={active || isAdd ? 2.2 : 1.8}
                    aria-hidden="true"
                  />
                  {id === 'avvisi' && alertCount > 0 && (
                    <span className="absolute -top-1.5 -right-2 flex size-4 items-center justify-center rounded-full bg-accent text-[10px] font-semibold text-accent-foreground">
                      {alertCount}
                      <span className="sr-only"> promemoria imminenti</span>
                    </span>
                  )}
                </span>
                {label}
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
