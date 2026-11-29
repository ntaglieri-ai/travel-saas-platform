'use client'

import { Cloud, CloudOff, Loader2, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { pull, useSyncStatus } from '@/lib/cloud-sync'

const timeFormatter = new Intl.DateTimeFormat('it-IT', { hour: '2-digit', minute: '2-digit' })

export function SyncStatus() {
  const { state, lastSyncedAt } = useSyncStatus()
  if (state === 'disabled') return null

  const copy = {
    syncing: { icon: Loader2, title: 'Sincronizzazione…', text: 'Allineo i dati con gli altri telefoni.' },
    synced: {
      icon: Cloud,
      title: 'Sincronizzato',
      text: lastSyncedAt
        ? `Stessi dati su tutti i telefoni · ultimo aggiornamento alle ${timeFormatter.format(lastSyncedAt)}.`
        : 'Stessi dati su tutti i telefoni.',
    },
    offline: {
      icon: CloudOff,
      title: 'Offline',
      text: 'Le modifiche restano sul telefono e vengono inviate appena torni online.',
    },
  }[state]
  const Icon = copy.icon

  return (
    <section aria-live="polite" className="flex items-center gap-3 rounded-2xl border p-4">
      <Icon
        className={state === 'syncing' ? 'size-5 shrink-0 animate-spin text-accent' : 'size-5 shrink-0 text-accent'}
        aria-hidden="true"
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <p className="text-sm font-semibold">{copy.title}</p>
        <p className="text-xs leading-relaxed text-muted-foreground">{copy.text}</p>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="shrink-0 rounded-full"
        onClick={() => void pull()}
        disabled={state === 'syncing'}
        aria-label="Sincronizza ora"
      >
        <RefreshCw aria-hidden="true" />
      </Button>
    </section>
  )
}
