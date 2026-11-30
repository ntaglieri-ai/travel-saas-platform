'use client'

import { ArrowUpRight, Download, Palette, Trash2, Upload } from 'lucide-react'
import Link from 'next/link'
import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { useAgency } from '@/components/agency-provider'
import { InstallAppCard } from '@/components/install-app-card'
import { SyncStatus } from '@/components/sync-status'
import { TripDatesForm } from '@/components/trip-dates'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { slugify } from '@/lib/agency'
import { clearAllData, createBackup, itemsStore, parseBackup, restoreBackup, usePersistentStore } from '@/lib/storage'

type SettingsDialogProps = { open: boolean; onOpenChange: (open: boolean) => void }

export function SettingsDialog({ open, onOpenChange }: SettingsDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] gap-6 overflow-y-auto p-6 text-foreground sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-serif text-3xl font-normal">Il tuo viaggio</DialogTitle>
          <DialogDescription>Date, backup e trasferimento dei dati tra dispositivi.</DialogDescription>
        </DialogHeader>
        {open && <SettingsBody onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  )
}

function SettingsBody({ onDone }: { onDone: () => void }) {
  const items = usePersistentStore(itemsStore)
  const agency = useAgency()
  const [confirmReset, setConfirmReset] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const exportJson = () => {
    const backup = createBackup()
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${slugify(agency.name)}-backup-${new Date().toISOString().slice(0, 10)}.json`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
    toast.success('Backup esportato', { description: `${backup.items.length} elementi salvati nel file.` })
  }

  const importJson = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      const previous = createBackup()
      const backup = parseBackup(await file.text())
      restoreBackup(backup)
      toast.success('Backup importato', {
        description: `${backup.items.length} elementi ripristinati.`,
        action: { label: 'Annulla', onClick: () => restoreBackup(previous) },
      })
      onDone()
    } catch (error) {
      toast.error('Importazione non riuscita', {
        description: error instanceof Error ? error.message : 'File non valido.',
      })
    }
  }

  const reset = () => {
    if (!confirmReset) {
      setConfirmReset(true)
      return
    }
    const previous = createBackup()
    clearAllData()
    toast('Tutti i dati sono stati eliminati', {
      action: { label: 'Annulla', onClick: () => restoreBackup(previous) },
    })
    onDone()
  }

  return (
    <div className="flex flex-col gap-6">
      <InstallAppCard />
      <SyncStatus />

      <section className="flex flex-col gap-4">
        <h3 className="text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase">Date del viaggio</h3>
        <TripDatesForm onSaved={onDone} />
      </section>

      <section className="flex flex-col gap-3 border-t pt-6">
        <h3 className="text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase">Backup / Esporta & Importa JSON</h3>
        <p className="text-sm leading-relaxed text-muted-foreground text-pretty">
          {(items || []).length} {(items || []).length === 1 ? 'elemento' : 'elementi'} nel viaggio. Esporta un file come copia
          di sicurezza, oppure importalo per ripristinare tutto.
        </p>
        <div className="grid grid-cols-2 gap-2">
          <Button type="button" variant="outline" size="lg" className="h-11 rounded-full" onClick={exportJson}>
            <Download aria-hidden="true" />
            Esporta
          </Button>
          <Button type="button" variant="outline" size="lg" className="h-11 rounded-full" onClick={() => fileRef.current?.click()}>
            <Upload aria-hidden="true" />
            Importa
          </Button>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="sr-only"
          tabIndex={-1}
          aria-label="Scegli un file di backup JSON"
          onChange={importJson}
        />
        <p className="text-xs leading-relaxed text-muted-foreground">L’importazione sostituisce i dati attuali.</p>
      </section>

      <section className="flex flex-col gap-3 border-t pt-6">
        <h3 className="text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase">Agenzia</h3>
        <Link
          href="/settings"
          onClick={onDone}
          className="group flex items-center gap-3 rounded-2xl border bg-card p-4 transition-colors hover:bg-secondary"
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent/10">
            <Palette className="size-4 text-accent" aria-hidden="true" />
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="text-sm font-medium">Personalizza il brand</span>
            <span className="text-xs text-muted-foreground">Nome, logo, colori e telefono di {agency.name}</span>
          </span>
          <ArrowUpRight
            className="ml-auto size-4 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </Link>
      </section>

      <section className="flex flex-col gap-3 border-t pt-6">
        <Button
          type="button"
          variant={confirmReset ? 'destructive' : 'ghost'}
          size="lg"
          className="h-11 rounded-full text-destructive"
          onClick={reset}
        >
          <Trash2 aria-hidden="true" />
          {confirmReset ? 'Conferma: elimina tutto' : 'Cancella tutti i dati'}
        </Button>
      </section>
    </div>
  )
}
