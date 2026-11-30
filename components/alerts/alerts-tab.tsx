'use client'

import { AgencyContactCard } from '@/components/alerts/agency-contact-card'
import { LocalTips } from '@/components/alerts/local-tips'
import { NotificationCard } from '@/components/alerts/notification-card'
import { PreDepartureChecklist } from '@/components/alerts/pre-departure-checklist'
import { UpcomingReminders } from '@/components/alerts/upcoming-reminders'
import type { TimelineEntry } from '@/lib/timeline'

export function AlertsTab({ entries }: { entries: TimelineEntry[] }) {
  return (
    <div className="flex flex-col gap-8">
      <div className="rise-in flex flex-col gap-2 pt-2">
        <p className="text-xs font-medium tracking-[0.24em] text-accent uppercase">Promemoria</p>
        <h1 className="font-serif text-5xl leading-none text-balance">Avvisi</h1>
        <p className="max-w-md text-sm leading-relaxed text-muted-foreground text-pretty">
          Ti avvisiamo 3 ore prima di voli e treni e 2 ore prima di check-in, check-out, parcheggi e prenotazioni, in base
          a date e orari che hai inserito.
        </p>
      </div>
      <AgencyContactCard />
      <NotificationCard />
      <UpcomingReminders entries={entries} />
      <PreDepartureChecklist />
      <LocalTips />
    </div>
  )
}
