'use client'

import { BellRing, Clock } from 'lucide-react'
import { formatCompactDay, formatRelative, useNow } from '@/lib/time'
import { dueReminders, entryReminderTitle, reminderWindow, type TimelineEntry } from '@/lib/timeline'
import { cn } from '@/lib/utils'

const timeFormatter = new Intl.DateTimeFormat('it-IT', { hour: '2-digit', minute: '2-digit' })

export function UpcomingReminders({ entries }: { entries: TimelineEntry[] }) {
  const now = useNow()
  if (now === null) return null

  const due = new Set((dueReminders(entries || [], now) || []).map((entry) => entry.key))
  const scheduled = entries.filter((entry) => entry.time && entry.at > now).slice(0, 6)

  return (
    <section aria-labelledby="upcoming-title" className="flex flex-col gap-3">
      <h2 id="upcoming-title" className="font-serif text-3xl leading-none">
        Promemoria programmati
      </h2>

      {scheduled.length > 0 ? (
        <ul className="flex flex-col divide-y overflow-hidden rounded-2xl border bg-card">
          {(scheduled || []).map((entry) => {
            const isDue = due.has(entry.key)
            const remindAt = timeFormatter.format(new Date(entry.at - reminderWindow(entry)))
            return (
              <li key={entry.key} className={cn('flex items-center gap-3 px-4 py-3.5', isDue && 'bg-accent/5')}>
                <BellRing className={cn('size-4 shrink-0', isDue ? 'text-accent' : 'text-muted-foreground')} aria-hidden="true" />
                <div className="flex min-w-0 flex-1 flex-col">
                  <p className="truncate text-sm font-medium">{entryReminderTitle(entry)}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {formatCompactDay(entry.date)} alle {entry.time} · avviso alle {remindAt}
                  </p>
                </div>
                <p className={cn('shrink-0 text-xs font-medium tabular-nums', isDue ? 'text-accent' : 'text-muted-foreground')}>
                  {formatRelative(entry.at - now)}
                </p>
              </li>
            )
          })}
        </ul>
      ) : (
        <div className="flex items-start gap-3 rounded-2xl border bg-card p-4">
          <Clock className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
          <div className="flex flex-col gap-1 text-sm">
            <p className="font-medium">Nessun promemoria in programma</p>
            <p className="leading-relaxed text-muted-foreground text-pretty">
              Aggiungi voli, hotel o prenotazioni con data e ora: i promemoria compariranno qui automaticamente.
            </p>
          </div>
        </div>
      )}
    </section>
  )
}
