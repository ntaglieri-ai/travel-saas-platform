'use client'

import { Check, Copy, Link2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { tripLinkPath } from '@/lib/trip-token'

export type TripLink = {
  id: string
  clientName: string
  destination: string
  token: string
}

/** Private links that open each trip on the traveller's phone. */
export function TripLinks({ trips }: { trips: TripLink[] }) {
  const [origin, setOrigin] = useState('')
  useEffect(() => setOrigin(window.location.origin), [])

  return (
    <section className="rise-in mt-8 flex flex-col gap-5 rounded-3xl border bg-card p-5 sm:p-6">
      <div className="flex flex-col gap-1.5">
        <p className="font-serif text-sm text-accent italic">04</p>
        <h2 className="font-serif text-3xl leading-none">Link dei viaggiatori</h2>
        <p className="max-w-xl text-sm leading-relaxed text-muted-foreground text-pretty">
          Ogni viaggio si apre solo con il suo link privato. Mandalo al cliente: chi lo possiede vede e modifica quel
          viaggio, quindi non pubblicarlo.
        </p>
      </div>

      {trips.length === 0 ? (
        <p className="rounded-2xl bg-secondary px-4 py-3 text-sm text-muted-foreground">Nessun viaggio per ora.</p>
      ) : (
        <ul className="flex flex-col divide-y rounded-2xl border">
          {trips.map((trip) => (
            <TripLinkRow key={trip.id} trip={trip} url={origin ? `${origin}${tripLinkPath(trip.token)}` : ''} />
          ))}
        </ul>
      )}
    </section>
  )
}

function TripLinkRow({ trip, url }: { trip: TripLink; url: string }) {
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), 2000)
    return () => clearTimeout(timer)
  }, [copied])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      toast.success('Link copiato', { description: `Il viaggio di ${trip.clientName} è pronto da inviare.` })
    } catch {
      toast.error('Copia non riuscita', { description: 'Seleziona il link e copialo a mano.' })
    }
  }

  return (
    <li className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-start gap-3">
        <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-accent/10">
          <Link2 className="size-4 text-accent" aria-hidden="true" />
        </span>
        <div className="flex min-w-0 flex-col gap-0.5">
          <p className="font-medium">{trip.clientName}</p>
          <p className="text-sm text-muted-foreground">{trip.destination}</p>
          <p className="truncate font-mono text-xs text-muted-foreground select-all">{url || '…'}</p>
        </div>
      </div>
      <Button
        type="button"
        variant="outline"
        className="h-9 shrink-0 rounded-full px-3.5"
        onClick={copy}
        disabled={!url}
      >
        {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
        {copied ? 'Copiato' : 'Copia link'}
      </Button>
    </li>
  )
}
