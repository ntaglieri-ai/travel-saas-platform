'use client'
import { useRef, useState, type ReactNode } from 'react'
import { saveRecord } from '@/app/dashboard/workspace-actions'
import { toast } from 'sonner'
export function RecordForm({
  label,
  agency,
  kind,
  id = '',
  trip = '',
  remove = false,
  onPreview,
  children,
}: {
  label: string
  agency: string
  kind: string
  id?: string
  trip?: string
  remove?: boolean
  onPreview?: (data: FormData) => string
  children?: ReactNode
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDialogElement>(null)
  const [error, setError] = useState(''),
    [busy, setBusy] = useState(false)
  return (
    <>
      <button
        type="button"
        id={label === 'Nuova offerta' ? 'new-offers' : undefined}
        className={
          remove
            ? 'text-sm text-destructive cursor-pointer'
            : 'cursor-pointer rounded-full bg-primary px-4 py-2 text-sm text-primary-foreground'
        }
        onClick={() => {
          setOpen(true)
          setError('')
          ref.current?.showModal()
        }}
      >
        {label}
      </button>
      <dialog
        aria-label={label}
        ref={ref}
        className="m-auto max-h-[90dvh] w-[min(94vw,36rem)] overflow-auto rounded-3xl bg-card p-6 text-foreground backdrop:bg-black/50"
        onClose={() => setOpen(false)}
        onCancel={(e) => {
          if (busy) e.preventDefault()
        }}
      >
        {open && (
          <form
            className="grid gap-4"
            onSubmit={async (e) => {
              e.preventDefault()
              const node = e.currentTarget
              setBusy(true)
              try {
                const data = new FormData(node)
                const msg = onPreview ? onPreview(data) : await saveRecord(data)
                setError(msg)
                if (!msg) {
                  ref.current?.close()
                  toast.success(onPreview ? 'Aggiornato in anteprima' : remove ? 'Rimosso' : 'Salvato')
                }
              } catch {
                setError('Connessione interrotta. Verifica prima di riprovare.')
              } finally {
                setBusy(false)
              }
            }}
          >
            <h2 className="font-serif text-3xl">{label}</h2>
            <input type="hidden" name="agency" value={agency} />
            <input type="hidden" name="kindOf" value={kind} />
            <input type="hidden" name="trip" value={trip} />
            <input type="hidden" name="id" value={id} />
            {remove ? (
              <>
                <input type="hidden" name="intent" value="remove" />
                Rimuovere definitivamente questo elemento dal portale?
              </>
            ) : (
              children
            )}
            {error && (
              <p role="alert" className="text-destructive">
                {error}
              </p>
            )}
            <div className="flex justify-end gap-5">
              <button type="button" disabled={busy} onClick={() => ref.current?.close()}>
                Annulla
              </button>
              <button disabled={busy} className="rounded-full bg-primary px-5 py-2 text-primary-foreground">
                {busy ? 'Attendi…' : remove ? 'Rimuovi' : 'Salva'}
              </button>
            </div>
          </form>
        )}
      </dialog>
    </>
  )
}
