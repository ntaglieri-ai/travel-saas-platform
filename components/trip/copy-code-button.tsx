'use client'

import { Check, Copy } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

export function CopyCodeButton({ code, label = 'Codice' }: { code: string; label?: string }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      toast.success('Codice copiato', { description: code })
      setTimeout(() => setCopied(false), 1600)
    } catch {
      toast.error('Impossibile copiare il codice')
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="group flex min-w-0 items-center gap-3 rounded-xl border border-dashed bg-secondary px-3 py-2 text-left transition-colors hover:border-accent hover:bg-card"
    >
      <span className="flex min-w-0 flex-col">
        <span className="text-[11px] font-medium tracking-[0.14em] text-muted-foreground uppercase">{label}</span>
        <span className="truncate font-mono text-sm font-medium tracking-wide">{code}</span>
      </span>
      <span className="ml-auto flex shrink-0 items-center gap-1 text-xs font-medium text-muted-foreground group-hover:text-accent">
        {copied ? (
          <Check className="size-3.5 text-accent" aria-hidden="true" />
        ) : (
          <Copy className="size-3.5" aria-hidden="true" />
        )}
        {copied ? 'Copiato' : 'Copia codice'}
      </span>
    </button>
  )
}
