'use client'

import { CalendarRange, Pencil } from 'lucide-react'
import { useId } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { tripStore, usePersistentStore } from '@/lib/storage'
import { placeName, useTripMeta } from '@/lib/trip-meta'
import { formatTripRange } from '@/lib/time'
import { cn } from '@/lib/utils'

export function TripDatesForm({ onSaved, submitLabel = 'Salva date' }: { onSaved?: () => void; submitLabel?: string }) {
  const trip = usePersistentStore(tripStore)
  const id = useId()

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const start = String(data.get('start') ?? '')
    const end = String(data.get('end') ?? '')
    if (!start || !end) {
      toast.error('Inserisci entrambe le date')
      return
    }
    if (end < start) {
      toast.error('Controlla le date', { description: 'Il ritorno non può precedere la partenza.' })
      return
    }
    tripStore.set({ start, end })
    toast.success('Date del viaggio salvate', { description: formatTripRange(start, end) })
    onSaved?.()
  }

  return (
    <form key={`${trip.start}|${trip.end}`} onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="flex min-w-0 flex-col gap-2">
          <Label htmlFor={`${id}-start`}>Data di partenza</Label>
          <Input
            id={`${id}-start`}
            name="start"
            type="date"
            required
            defaultValue={trip.start}
            className="h-11 min-w-0 text-base md:text-sm"
          />
        </div>
        <div className="flex min-w-0 flex-col gap-2">
          <Label htmlFor={`${id}-end`}>Data di ritorno</Label>
          <Input
            id={`${id}-end`}
            name="end"
            type="date"
            required
            defaultValue={trip.end}
            className="h-11 min-w-0 text-base md:text-sm"
          />
        </div>
      </div>
      <Button type="submit" size="lg" className="h-11 rounded-full">
        {submitLabel}
      </Button>
    </form>
  )
}

export function TripDatesDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const place = placeName(useTripMeta())
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-6 p-6 text-foreground sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-serif text-3xl font-normal">Date del viaggio</DialogTitle>
          <DialogDescription>{place ? `Quando parti e quando torni da ${place}?` : 'Quando parti e quando torni?'}</DialogDescription>
        </DialogHeader>
        {open && <TripDatesForm onSaved={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  )
}

export function TripDateBadge({ onEdit, className }: { onEdit: () => void; className?: string }) {
  const trip = usePersistentStore(tripStore)
  if (!trip.start || !trip.end) return null
  const range = formatTripRange(trip.start, trip.end)

  return (
    <button
      type="button"
      onClick={onEdit}
      aria-label={`Date del viaggio: ${range}. Modifica`}
      className={cn(
        'group inline-flex items-center gap-2 rounded-full border bg-secondary px-4 py-2 text-sm font-medium transition-colors hover:border-accent',
        className,
      )}
    >
      <CalendarRange className="size-4 text-accent" aria-hidden="true" />
      <span className="font-serif text-lg leading-none italic">{range}</span>
      <Pencil className="size-3.5 text-muted-foreground group-hover:text-accent" aria-hidden="true" />
    </button>
  )
}
