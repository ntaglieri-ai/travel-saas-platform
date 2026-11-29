'use client'

import { toast } from 'sonner'
import { HotelSearchLinks } from '@/components/add/hotel-search-links'
import { ItemForm } from '@/components/add/item-form'
import { PasteConfirmation } from '@/components/add/paste-confirmation'
import { TripDatesForm } from '@/components/trip-dates'
import { ITEM_KINDS } from '@/lib/categories'
import { defaultValues } from '@/lib/forms'
import { tripStore, usePersistentStore } from '@/lib/storage'
import type { ItemKind, TripItem } from '@/lib/trip-data'
import { cn } from '@/lib/utils'

export type EditorState = {
  kind: ItemKind
  item?: TripItem
  draft?: Record<string, string>
  autofilled?: string[]
  nonce: number
}

type AddTabProps = {
  editor: EditorState
  onKindChange: (kind: ItemKind) => void
  onApplyDraft: (kind: ItemKind, values: Record<string, string>) => void
  onSave: (item: TripItem) => void
  onCancelEdit: () => void
}

export function AddTab({ editor, onKindChange, onApplyDraft, onSave, onCancelEdit }: AddTabProps) {
  const trip = usePersistentStore(tripStore)
  const { kind, item } = editor
  const isEditing = Boolean(item)
  const initial = item
    ? (item as unknown as Record<string, string>)
    : { ...defaultValues(kind, trip), ...editor.draft }

  const handleSubmit = (values: Record<string, string>) => {
    if (kind === 'hotel' && values.checkOutDate && values.checkInDate && values.checkOutDate < values.checkInDate) {
      toast.error('Controlla le date', { description: 'Il check-out non può precedere il check-in.' })
      return
    }
    if (kind === 'parcheggio' && values.outDate && values.outDate < values.inDate) {
      toast.error('Controlla le date', { description: 'L’uscita non può precedere l’ingresso.' })
      return
    }
    onSave({ ...(item ?? {}), ...values, id: item?.id ?? crypto.randomUUID(), kind } as TripItem)
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="rise-in flex flex-col gap-2 pt-2">
        <p className="text-xs font-medium tracking-[0.24em] text-accent uppercase">
          {isEditing ? 'Modifica' : 'Nuovo elemento'}
        </p>
        <h1 className="font-serif text-5xl leading-none text-balance">
          {isEditing ? ITEM_KINDS[kind].label : 'Aggiungi al viaggio'}
        </h1>
        <p className="max-w-md text-sm leading-relaxed text-muted-foreground text-pretty">
          {isEditing
            ? 'Aggiorna i dettagli: le modifiche vengono salvate su questo dispositivo.'
            : 'Scegli cosa inserire. Tutto resta salvato sul tuo dispositivo, anche offline.'}
        </p>
      </div>

      {!isEditing && <PasteConfirmation activeKind={kind} onApply={onApplyDraft} />}

      {!isEditing && (
        <section aria-labelledby="add-trip-dates" className="flex flex-col gap-4 rounded-2xl border bg-card p-5">
          <h2
            id="add-trip-dates"
            className="text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase"
          >
            Date del viaggio
          </h2>
          <TripDatesForm submitLabel={trip.start && trip.end ? 'Aggiorna date' : 'Salva date'} />
        </section>
      )}

      {!isEditing && (
        <div
          role="group"
          aria-label="Tipo di elemento"
          className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]"
        >
          {(Object.keys(ITEM_KINDS) as ItemKind[]).map((value) => {
            const { short, icon: Icon } = ITEM_KINDS[value]
            const active = value === kind
            return (
              <button
                key={value}
                type="button"
                aria-pressed={active}
                onClick={() => onKindChange(value)}
                className={cn(
                  'flex shrink-0 flex-col items-center gap-2 rounded-2xl border px-4 py-3 text-xs font-medium transition-colors',
                  active
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'bg-card text-muted-foreground hover:text-foreground',
                )}
              >
                <Icon className={cn('size-5', active && 'text-accent')} aria-hidden="true" />
                {short}
              </button>
            )
          })}
        </div>
      )}

      {kind === 'hotel' && !isEditing && <HotelSearchLinks />}

      <ItemForm
        autofilled={editor.autofilled}
        key={`${kind}-${item?.id ?? `new-${trip.start}-${trip.end}`}-${editor.nonce}`}
        kind={kind}
        initial={initial}
        isEditing={isEditing}
        onSubmit={handleSubmit}
        onCancel={isEditing ? onCancelEdit : undefined}
      />
    </div>
  )
}
