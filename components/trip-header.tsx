'use client'

import { Anchor, Settings2 } from 'lucide-react'
import { useState } from 'react'
import { SettingsDialog } from '@/components/settings-dialog'

export function TripHeader() {
  const [settingsOpen, setSettingsOpen] = useState(false)

  return (
    <header className="sticky top-0 z-30 bg-primary/95 text-primary-foreground backdrop-blur-md">
      <div className="mx-auto flex max-w-2xl items-center justify-between gap-3 px-4 pt-[calc(env(safe-area-inset-top)+0.75rem)] pb-3">
        <p className="flex items-center gap-2">
          <Anchor className="size-4 text-accent" aria-hidden="true" />
          <span className="font-serif text-2xl leading-none tracking-tight">Amburgo</span>
        </p>
        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          className="flex size-10 items-center justify-center rounded-full text-primary-foreground/80 transition-colors hover:bg-primary-foreground/10 hover:text-primary-foreground"
          aria-label="Impostazioni e backup"
        >
          <Settings2 className="size-5" aria-hidden="true" />
        </button>
      </div>
      <SettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} />
    </header>
  )
}
