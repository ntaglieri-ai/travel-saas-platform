'use client'

import { ArrowRight, LogIn, LogOut, MapPin, Navigation, Pencil, Trash2 } from 'lucide-react'
import { CopyCodeButton } from '@/components/trip/copy-code-button'
import { ITEM_KINDS, RESERVATION_CATEGORIES } from '@/lib/categories'
import { formatCompactDay, mapsUrl } from '@/lib/time'
import { entryLocation, entryTitle, type TimelineEntry } from '@/lib/timeline'
import { cn } from '@/lib/utils'

type TimelineCardProps = {
  entry: TimelineEntry
  isPast: boolean
  isNext: boolean
  onEdit: () => void
  onDelete: () => void
}

function kindLabel(entry: TimelineEntry) {
  const { item } = entry
  if (item.kind === 'hotel') return entry.phase === 'checkin' ? 'Check-in hotel' : 'Check-out hotel'
  if (item.kind === 'prenotazione') return RESERVATION_CATEGORIES[item.category]?.label ?? 'Prenotazione'
  if (item.kind === 'trasporto') return 'Partenza'
  return 'Parcheggio · ingresso'
}

export function TimelineCard({ entry, isPast, isNext, onEdit, onDelete }: TimelineCardProps) {
  const { item } = entry
  const Icon =
    item.kind === 'hotel'
      ? entry.phase === 'checkin'
        ? LogIn
        : LogOut
      : item.kind === 'prenotazione'
        ? (RESERVATION_CATEGORIES[item.category]?.icon ?? ITEM_KINDS.prenotazione.icon)
        : ITEM_KINDS[item.kind].icon
  const title = entryTitle(entry)
  const location = entryLocation(entry)
  const isCheckout = entry.phase === 'checkout'
  const code = item.code

  return (
    <article className={cn('relative flex gap-3', isPast && 'opacity-55')}>
      <div className="flex w-12 shrink-0 flex-col items-center gap-2 pt-1">
        <span className="font-mono text-sm font-medium tabular-nums">{entry.time || '—'}</span>
        <span
          className={cn(
            'relative z-10 flex size-9 items-center justify-center rounded-full border bg-card',
            isNext && 'border-accent bg-accent text-accent-foreground',
          )}
        >
          <Icon className="size-4" aria-hidden="true" />
        </span>
      </div>

      <div
        className={cn(
          'flex min-w-0 flex-1 flex-col gap-3 rounded-2xl border bg-card p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]',
          isNext && 'border-accent/40',
          isCheckout && 'bg-secondary/60 shadow-none',
        )}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 flex-col gap-1">
            <p className="text-xs font-medium tracking-[0.14em] text-muted-foreground uppercase">
              {kindLabel(entry)}
              {isNext && <span className="text-accent"> · Prossimo</span>}
            </p>
            <h3 className="text-base font-semibold text-pretty break-words">{title}</h3>
          </div>
          <div className="-mt-1 -mr-1 flex shrink-0">
            <button
              type="button"
              onClick={onEdit}
              className="rounded-full p-2.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              aria-label={`Modifica ${title}`}
            >
              <Pencil className="size-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onDelete}
              className="rounded-full p-2.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-destructive"
              aria-label={`Elimina ${title}`}
            >
              <Trash2 className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {!isCheckout && <EntryDetails entry={entry} />}

        {location && !isCheckout && item.kind !== 'trasporto' && (
          <p className="flex items-start gap-2 text-sm text-muted-foreground">
            <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span className="text-pretty break-words">{location}</span>
          </p>
        )}

        {item.notes && !isCheckout && <p className="text-sm leading-relaxed text-pretty break-words">{item.notes}</p>}

        {!isCheckout && (code || location) && (
          <div className="flex flex-col gap-2 border-t pt-3">
            {code && <CopyCodeButton code={code} label={item.kind === 'parcheggio' ? 'Codice / Targa' : 'Codice'} />}
            {location && (
              <a
                href={mapsUrl(location)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 rounded-full bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-transform active:scale-[0.98]"
              >
                <Navigation className="size-4" aria-hidden="true" />
                Apri in Google Maps
              </a>
            )}
          </div>
        )}
      </div>
    </article>
  )
}

function Detail({ label, value }: { label: string; value: string }) {
  if (!value) return null
  return (
    <div className="flex min-w-0 flex-col">
      <dt className="text-[11px] font-medium tracking-[0.12em] text-muted-foreground uppercase">{label}</dt>
      <dd className="truncate text-sm font-medium">{value}</dd>
    </div>
  )
}

function EntryDetails({ entry }: { entry: TimelineEntry }) {
  const { item } = entry

  if (item.kind === 'trasporto') {
    return (
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-3 rounded-xl bg-secondary px-3 py-3">
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="font-serif text-2xl leading-none tabular-nums">{item.departTime}</span>
            <span className="mt-1 truncate text-xs text-muted-foreground">{item.from}</span>
          </div>
          <ArrowRight className="size-4 shrink-0 text-accent" aria-hidden="true" />
          <div className="flex min-w-0 flex-1 flex-col items-end text-right">
            <span className="font-serif text-2xl leading-none tabular-nums">{item.arriveTime || '—'}</span>
            <span className="mt-1 w-full truncate text-xs text-muted-foreground">{item.to}</span>
          </div>
        </div>
        {item.terminal && (
          <dl className="grid grid-cols-2 gap-3">
            <Detail label="Terminal / Gate" value={item.terminal} />
          </dl>
        )}
      </div>
    )
  }

  if (item.kind === 'hotel') {
    return (
      <dl className="grid grid-cols-2 gap-3">
        <Detail
          label="Check-out"
          value={item.checkOutDate ? `${formatCompactDay(item.checkOutDate)} ${item.checkOutTime}`.trim() : ''}
        />
        <Detail label="Camera / Contatto" value={item.room} />
      </dl>
    )
  }

  if (item.kind === 'parcheggio') {
    return (
      <dl className="grid grid-cols-2 gap-3">
        <Detail label="Uscita" value={item.outDate ? `${formatCompactDay(item.outDate)} ${item.outTime}`.trim() : ''} />
        <Detail label="Posto / Piano" value={item.spot} />
      </dl>
    )
  }

  return null
}
