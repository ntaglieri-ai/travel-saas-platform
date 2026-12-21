'use client'

import Link from 'next/link'
import { Check, Copy, KeyRound, Loader2, Plus, QrCode, Trash2 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useState, useTransition } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { resolveCover } from '@/lib/trip-covers'
import { tripLinkPath } from '@/lib/trip-token'
import { TRIP_STATUS_LABEL, tripStatus, type StaffTrip, type TripStatus } from '@/lib/trips'
import { cn } from '@/lib/utils'
import { CreateTripDialog } from './create-trip-dialog'
import { deleteTrip, rotateAccess } from '@/app/dashboard/trip-actions'
import { TripQrDialog } from './trip-qr-dialog'

const STATUS_STYLE: Record<TripStatus, string> = {
  ongoing: 'bg-accent text-accent-foreground',
  upcoming: 'bg-accent/15 text-accent',
  unplanned: 'bg-secondary text-muted-foreground',
  past: 'bg-secondary text-muted-foreground/70',
}

const dateFormatter = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'short' })
const formatDay = (day: string) => dateFormatter.format(new Date(`${day}T12:00:00`))

export function TripsSection({
  initialTrips,
  today,
  admin,
}: {
  admin: boolean
  initialTrips: StaffTrip[]
  today: string
}) {
  const router = useRouter()
  const [trips, setTrips] = useState(initialTrips)
  const [origin, setOrigin] = useState('')
  const [creating, setCreating] = useState(false)
  const [qrTrip, setQrTrip] = useState<StaffTrip | null>(null)
  const [deleting, setDeleting] = useState<StaffTrip | null>(null)

  useEffect(() => {
    setOrigin(window.location.origin)
    const url = new URL(window.location.href)
    if (url.searchParams.get('nuovo') === '1') {
      setCreating(true)
      url.searchParams.delete('nuovo')
      history.replaceState(history.state, '', url.pathname + url.search)
    }
  }, [])
  useEffect(() => setTrips(initialTrips), [initialTrips])

  const linkFor = (trip: StaffTrip) => (origin ? `${origin}${tripLinkPath(trip.token)}` : '')

  return (
    <section
      aria-labelledby="trips-title"
      className="rise-in flex flex-col gap-5 rounded-3xl border bg-card p-5 [animation-delay:160ms] sm:p-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-1.5">
          <h2 id="trips-title" className="font-serif text-3xl leading-none">
            Tutti i viaggi
          </h2>
          <p className="max-w-xl text-sm leading-relaxed text-muted-foreground text-pretty">
            Ogni viaggio si apre solo con il suo link privato o con il QR. Chi li possiede vede e modifica quel
            viaggio: inviali solo al cliente.
          </p>
        </div>
        <Button
          type="button"
          size="lg"
          className="h-11 shrink-0 rounded-full px-5"
          id="create-trip"
          onClick={() => setCreating(true)}
        >
          <Plus aria-hidden="true" />
          Crea Nuovo Viaggio
        </Button>
      </div>

      {trips.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl bg-secondary px-4 py-10 text-center">
          <p className="font-serif text-2xl">Nessun viaggio per ora</p>
          <p className="max-w-xs text-sm text-muted-foreground">
            Crea il primo: nome del cliente e destinazione bastano.
          </p>
        </div>
      ) : (
        <ul className="flex flex-col divide-y rounded-2xl border">
          {trips.map((trip) => (
            <TripRow
              admin={admin}
              key={trip.id}
              trip={trip}
              url={linkFor(trip)}
              status={tripStatus(trip, today)}
              onQr={() => setQrTrip(trip)}
              onDelete={() => setDeleting(trip)}
            />
          ))}
        </ul>
      )}

      <CreateTripDialog
        open={creating}
        onOpenChange={setCreating}
        onCreated={(trip) => {
          setTrips((prev) => [trip, ...prev])
          setCreating(false)
          setQrTrip(trip)
          router.refresh()
        }}
      />
      <TripQrDialog
        trip={qrTrip}
        url={qrTrip ? linkFor(qrTrip) : ''}
        onOpenChange={(open) => !open && setQrTrip(null)}
      />
      <DeleteTripDialog
        trip={deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        onDeleted={(id) => {
          setTrips((prev) => prev.filter((trip) => trip.id !== id))
          setDeleting(null)
          router.refresh()
        }}
      />
    </section>
  )
}

type TripRowProps = {
  admin: boolean
  trip: StaffTrip
  url: string
  status: TripStatus
  onQr: () => void
  onDelete: () => void
}

function TripRow({ admin, trip, url, status, onQr, onDelete }: TripRowProps) {
  const [copied, setCopied] = useState(false)
  const cover = resolveCover(trip.coverUrl)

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
      toast.error('Copia non riuscita', { description: 'Apri il QR e usa “Copia link”.' })
    }
  }

  return (
    <li className="flex flex-col gap-4 p-4 md:flex-row md:items-center md:justify-between">
      <div className="flex min-w-0 items-center gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={cover.url}
          alt=""
          className="size-16 shrink-0 rounded-xl bg-primary object-cover"
          loading="lazy"
        />
        <div className="flex min-w-0 flex-col gap-1">
          <Link
            className="truncate font-serif text-2xl leading-none underline decoration-accent/50 underline-offset-4"
            href={'/dashboard/itinerari/' + trip.id}
          >
            {trip.destination} ↗
          </Link>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
            <span className="truncate">{trip.clientName}</span>
            <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-semibold', STATUS_STYLE[status])}>
              {TRIP_STATUS_LABEL[status]}
              {trip.start && trip.end && ` · ${formatDay(trip.start)} – ${formatDay(trip.end)}`}
            </span>
          </p>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <span className="font-mono">{trip.slug}</span>
            <span className="flex items-center gap-1" title="PIN del viaggio">
              <KeyRound className="size-3 text-accent" aria-hidden="true" />
              <span className="sr-only">PIN</span>
              <span className="font-mono tracking-widest">{trip.pinCode}</span>
            </span>
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {process.env.NEXT_PUBLIC_LOCAL_DESK === '1' ? (
          <a href={url} target="_blank" rel="noreferrer">
            Anteprima su questo PC ↗
          </a>
        ) : (
          <>
            <Button
              type="button"
              variant="outline"
              className="h-9 rounded-full px-3.5"
              onClick={copy}
              disabled={!url}
            >
              {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
              {copied ? 'Copiato' : 'Copia link'}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-9 rounded-full px-3.5"
              onClick={onQr}
              disabled={!url}
            >
              <QrCode aria-hidden="true" />
              QR Code
            </Button>
          </>
        )}
        {admin && (
          <>
            <Button
              type="button"
              variant="outline"
              className="h-9 rounded-full px-3"
              onClick={async () => {
                if (!window.confirm('Revocare link, QR e codice attuali e generarne di nuovi per questo viaggio?'))
                  return
                if (await rotateAccess(trip.id)) window.location.reload()
                else toast.error('Revoca non riuscita')
              }}
            >
              Revoca accesso
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-9 rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
              onClick={onDelete}
              aria-label={`Elimina il viaggio di ${trip.clientName} a ${trip.destination}`}
            >
              <Trash2 aria-hidden="true" />
            </Button>
          </>
        )}
      </div>
    </li>
  )
}

type DeleteTripDialogProps = {
  trip: StaffTrip | null
  onOpenChange: (open: boolean) => void
  onDeleted: (id: string) => void
}

function DeleteTripDialog({ trip, onOpenChange, onDeleted }: DeleteTripDialogProps) {
  const [pending, startTransition] = useTransition()

  const confirm = () => {
    if (!trip) return
    startTransition(async () => {
      const result = await deleteTrip(trip.id)
      if (!result.ok) {
        toast.error('Viaggio non eliminato', { description: result.error })
        return
      }
      toast('Viaggio eliminato', { description: `${trip.clientName} · ${trip.destination}` })
      onDeleted(trip.id)
    })
  }

  return (
    <Dialog open={Boolean(trip)} onOpenChange={(open) => !pending && onOpenChange(open)}>
      <DialogContent className="gap-6 p-6 text-foreground sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-serif text-3xl font-normal">Eliminare il viaggio?</DialogTitle>
          <DialogDescription>
            {trip && (
              <>
                Il viaggio di <strong className="text-foreground">{trip.clientName}</strong> a{' '}
                <strong className="text-foreground">{trip.destination}</strong> viene cancellato in modo definitivo,
                con tutti i dati inseriti dal cliente. Il suo link e il QR smettono di funzionare. Non si può
                annullare.
              </>
            )}
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            className="h-11 rounded-full px-5"
            onClick={() => onOpenChange(false)}
            disabled={pending}
          >
            Annulla
          </Button>
          <Button
            type="button"
            variant="destructive"
            className="h-11 rounded-full px-5"
            onClick={confirm}
            disabled={pending}
          >
            {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Trash2 aria-hidden="true" />}
            Elimina definitivamente
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
