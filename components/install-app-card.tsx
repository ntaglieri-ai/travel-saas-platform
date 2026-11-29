'use client'

import { Smartphone, X } from 'lucide-react'
import { useState } from 'react'

const DISMISS_KEY = 'amburgo:install-hint-dismissed'

function shouldShowHint() {
  if (typeof window === 'undefined') return false
  const standalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  return !standalone && localStorage.getItem(DISMISS_KEY) !== '1'
}

export function InstallAppCard() {
  const [visible, setVisible] = useState(shouldShowHint)
  if (!visible) return null

  const dismiss = () => {
    localStorage.setItem(DISMISS_KEY, '1')
    setVisible(false)
  }

  return (
    <section
      aria-labelledby="install-app-title"
      className="flex items-start gap-3 rounded-2xl border bg-secondary p-4 text-secondary-foreground"
    >
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-accent">
        <Smartphone className="size-4" aria-hidden="true" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <h3 id="install-app-title" className="text-sm font-semibold">
          Installa su iPhone o Android
        </h3>
        <p className="text-sm leading-relaxed text-muted-foreground">
          <span className="font-medium text-foreground">iPhone:</span> in Safari tocca{' '}
          <span className="font-medium text-foreground">{'Condividi → Aggiungi a schermata Home'}</span>.
        </p>
        <p className="text-sm leading-relaxed text-muted-foreground">
          <span className="font-medium text-foreground">Android:</span> in Chrome tocca{' '}
          <span className="font-medium text-foreground">{'Menu → Installa app'}</span>.
        </p>
      </div>
      <button
        type="button"
        onClick={dismiss}
        aria-label="Nascondi suggerimento installazione"
        className="-mt-1 -mr-1 flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-background hover:text-foreground"
      >
        <X className="size-4" aria-hidden="true" />
      </button>
    </section>
  )
}
