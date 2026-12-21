'use client'

import { useAgency } from '@/components/agency-provider'
import { Check, Loader2, Plus } from 'lucide-react'
import { useId, useState, useTransition } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { DEFAULT_TRIP_COVER, TRIP_COVERS } from '@/lib/trip-covers'
import type { StaffTrip } from '@/lib/trips'
import { cn } from '@/lib/utils'
import { createTrip, type TripField, type TripInput } from '@/app/dashboard/trip-actions'

const EMPTY: TripInput = { clientName: '', destination: '', tagline: '', coverUrl: '' }

type CreateTripDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreated: (trip: StaffTrip) => void
}

export function CreateTripDialog({ open, onOpenChange, onCreated }: CreateTripDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] gap-6 overflow-y-auto p-6 text-foreground sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-serif text-3xl font-normal">Nuovo viaggio</DialogTitle>
          <DialogDescription>
            Il link privato e il PIN vengono generati in automatico. Puoi inviarlo al cliente appena creato.
          </DialogDescription>
        </DialogHeader>
        {open && <CreateTripForm onCreated={onCreated} />}
      </DialogContent>
    </Dialog>
  )
}

function CreateTripForm({ onCreated }: { onCreated: (trip: StaffTrip) => void }) {
  const id = useId()
  const agency = useAgency()
  const [draft, setDraft] = useState<TripInput>(EMPTY)
  const [preset, setPreset] = useState(DEFAULT_TRIP_COVER.id)
  const [errors, setErrors] = useState<Partial<Record<TripField, string>>>({})
  const [pending, startTransition] = useTransition()

  const update = (field: TripField, value: string) => {
    setDraft((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }))
  }

  const customCover = draft.coverUrl.trim()
  const presetCover = TRIP_COVERS.find((cover) => cover.id === preset) ?? DEFAULT_TRIP_COVER

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    startTransition(async () => {
      const result = await createTrip({ ...draft, coverUrl: customCover || presetCover.url }, agency.id)
      if (!result.ok) {
        setErrors(result.fieldErrors ?? {})
        toast.error('Viaggio non creato', { description: result.error })
        return
      }
      toast.success('Viaggio creato', {
        description: `${result.trip.clientName} · ${result.trip.destination}. Ora puoi inviare il link.`,
      })
      onCreated(result.trip)
    })
  }

  const field = (name: TripField) => ({
    id: `${id}-${name}`,
    value: draft[name],
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => update(name, event.target.value),
    'aria-invalid': Boolean(errors[name]) || undefined,
    'aria-describedby': errors[name] ? `${id}-${name}-error` : undefined,
    className: 'h-11 rounded-xl bg-background px-3.5',
  })

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <Field label="Nome cliente" htmlFor={`${id}-clientName`} error={errors.clientName} errorId={`${id}-clientName-error`}>
        <Input {...field('clientName')} placeholder="Es. Mario Rossi" maxLength={80} autoComplete="off" required />
      </Field>
      <Field label="Destinazione" htmlFor={`${id}-destination`} error={errors.destination} errorId={`${id}-destination-error`}>
        <Input {...field('destination')} placeholder="Es. Parigi" maxLength={60} autoComplete="off" required />
      </Field>
      <Field
        label="Sottotitolo"
        optional
        htmlFor={`${id}-tagline`}
        error={errors.tagline}
        errorId={`${id}-tagline-error`}
      >
        <Input {...field('tagline')} placeholder="Es. La città delle luci, a passo lento" maxLength={120} />
      </Field>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 text-sm font-medium">Copertina</legend>
        <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Copertine predefinite">
          {TRIP_COVERS.map((cover) => {
            const selected = !customCover && cover.id === preset
            return (
              <button
                key={cover.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => {
                  setPreset(cover.id)
                  update('coverUrl', '')
                }}
                className={cn(
                  'group relative aspect-[4/3] overflow-hidden rounded-xl border-2 transition-colors',
                  selected ? 'border-accent' : 'border-transparent hover:border-border',
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={cover.url} alt="" className="size-full object-cover" loading="lazy" />
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-2 pt-4 pb-1.5 text-left text-xs font-medium text-white">
                  {cover.label}
                </span>
                {selected && (
                  <span className="absolute top-1.5 right-1.5 flex size-5 items-center justify-center rounded-full bg-accent text-accent-foreground">
                    <Check className="size-3" aria-hidden="true" />
                  </span>
                )}
              </button>
            )
          })}
        </div>
        <Field
          label="Oppure URL della tua foto"
          optional
          htmlFor={`${id}-coverUrl`}
          error={errors.coverUrl}
          errorId={`${id}-coverUrl-error`}
          hint="Foto orizzontale, almeno 1200 px di larghezza. Se la compili, sostituisce la copertina scelta sopra."
        >
          <Input {...field('coverUrl')} type="url" inputMode="url" placeholder="https://…/copertina.jpg" />
        </Field>
      </fieldset>

      <Button type="submit" size="lg" disabled={pending} className="h-12 rounded-full text-base">
        {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Plus aria-hidden="true" />}
        {pending ? 'Creazione…' : 'Crea viaggio'}
      </Button>
    </form>
  )
}

type FieldProps = {
  label: string
  htmlFor: string
  optional?: boolean
  error?: string
  errorId: string
  hint?: string
  children: React.ReactNode
}

function Field({ label, htmlFor, optional, error, errorId, hint, children }: FieldProps) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={htmlFor} className="flex items-baseline gap-1.5">
        {label}
        {optional && <span className="text-xs font-normal text-muted-foreground">facoltativo</span>}
      </Label>
      {children}
      {error ? (
        <p id={errorId} className="text-sm font-medium text-destructive">
          {error}
        </p>
      ) : (
        hint && <p className="text-xs leading-relaxed text-muted-foreground">{hint}</p>
      )}
    </div>
  )
}
