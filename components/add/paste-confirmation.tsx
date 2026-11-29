'use client'

import { ChevronDown, ClipboardPaste, Wand2, X } from 'lucide-react'
import { useId, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { ITEM_KINDS } from '@/lib/categories'
import { parseConfirmation } from '@/lib/parse-confirmation'
import { tripStore, usePersistentStore } from '@/lib/storage'
import type { ItemKind } from '@/lib/trip-data'
import { cn } from '@/lib/utils'

type PasteConfirmationProps = {
  activeKind: ItemKind
  onApply: (kind: ItemKind, values: Record<string, string>) => void
}

export function PasteConfirmation({ activeKind, onApply }: PasteConfirmationProps) {
  const trip = usePersistentStore(tripStore)
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const id = useId()

  const pasteFromClipboard = async () => {
    try {
      const clip = await navigator.clipboard.readText()
      if (clip) setText(clip)
    } catch {
      toast.error('Impossibile leggere gli appunti', { description: 'Tieni premuto nel riquadro e scegli “Incolla”.' })
    }
  }

  const autofill = () => {
    const fallbackYear = trip.start ? Number(trip.start.slice(0, 4)) : new Date().getFullYear()
    const { kind, values } = parseConfirmation(text, activeKind, fallbackYear)
    const count = Object.keys(values).length
    if (!kind || count === 0) {
      toast.error('Non ho trovato dati da compilare', {
        description: 'Prova a incollare il testo completo della conferma, con date, orari e codice.',
      })
      return
    }
    onApply(kind, values)
    setOpen(false)
    setText('')
    toast.success(`${count} ${count === 1 ? 'campo compilato' : 'campi compilati'}`, {
      description:
        kind !== activeKind
          ? `Riconosciuto come ${ITEM_KINDS[kind].short.toLowerCase()}: controlla i campi evidenziati e salva.`
          : 'Controlla i campi evidenziati e salva.',
    })
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-dashed bg-card">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={`${id}-panel`}
        onClick={() => setOpen((value) => !value)}
        className="flex w-full items-center gap-3 px-5 py-4 text-left"
      >
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent/10 text-accent">
          <ClipboardPaste className="size-4" aria-hidden="true" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-sm font-semibold">Incolla testo conferma</span>
          <span className="text-xs text-muted-foreground">Email o prenotazione: compiliamo i campi per te</span>
        </span>
        <ChevronDown
          className={cn('size-4 shrink-0 text-muted-foreground transition-transform', open && 'rotate-180')}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div id={`${id}-panel`} className="flex flex-col gap-3 border-t border-dashed px-5 pt-4 pb-5">
          <label htmlFor={`${id}-text`} className="sr-only">
            Testo della conferma
          </label>
          <Textarea
            id={`${id}-text`}
            value={text}
            onChange={(event) => setText(event.target.value)}
            rows={6}
            placeholder={'Es. “Codice di prenotazione: X7K2QP — Volo LH 287 MXP → HAM, 12 dicembre 2026, partenza 08:15”'}
            className="text-base leading-relaxed md:text-sm"
          />
          <p className="text-xs leading-relaxed text-muted-foreground text-pretty">
            Funziona con voli, treni, hotel, parcheggi e ristoranti in italiano, inglese e tedesco. Il testo resta sul tuo
            dispositivo.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" onClick={autofill} disabled={!text.trim()} className="rounded-full">
              <Wand2 aria-hidden="true" />
              Compila automaticamente
            </Button>
            {text ? (
              <Button type="button" variant="ghost" onClick={() => setText('')} className="rounded-full">
                <X aria-hidden="true" />
                Svuota
              </Button>
            ) : (
              <Button type="button" variant="ghost" onClick={pasteFromClipboard} className="rounded-full">
                <ClipboardPaste aria-hidden="true" />
                Incolla dagli appunti
              </Button>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
