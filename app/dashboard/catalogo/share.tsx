'use client'
import { useState, useRef, useTransition } from 'react'
import { waLink } from '@/lib/desk'
import { shareOffer } from './share-action'
import { toast } from 'sonner'
export function Share({
  agency,
  brand,
  offer,
  message,
  clients,
  trips,
  shared,
}: {
  agency: string
  brand: string
  offer: string
  message: string
  clients: { id: string; name: string; phone: string | null }[]
  trips: { id: string; client_name: string; destination: string; slug: string }[]
  shared: string[]
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const [selected, setSelected] = useState<string[]>([]),
    [busy, start] = useTransition()
  const [channel, setChannel] = useState('app')
  if (process.env.NEXT_PUBLIC_LOCAL_DESK === '1') return <small>Disponibile solo su questo PC</small>
  return (
    <>
      <button
        className="btn-send"
        onClick={() => {
          setSelected([])
          ref.current?.showModal()
        }}
      >
        📤 Invia
      </button>
      <dialog
        ref={ref}
        aria-label="Invia offerta ai clienti"
        className="m-auto w-[min(94vw,560px)] rounded-2xl bg-white p-6 text-slate-800 backdrop:bg-black/50"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">Invia offerta ai clienti</h2>
          <button className="action-link" onClick={() => ref.current?.close()}>
            Chiudi
          </button>
        </div>
        <p className="my-3">
          {brand} · {message}
        </p>
        <div className="mb-4 flex gap-2">
          {[
            ['app', 'Web-App'],
            ['wa', 'WhatsApp'],
          ].map(([key, title]) => (
            <button
              key={key}
              className={'cat-pill ' + (channel === key ? 'active' : '')}
              onClick={() => {
                setChannel(key)
                setSelected([])
              }}
            >
              {title}
            </button>
          ))}
        </div>
        {channel === 'app' ? (
          <>
            <p className="mb-3">
              Seleziona i portali a cui aggiungere l’offerta. Puoi ritirarla in qualsiasi momento.
            </p>
            {!trips.length && <p>Crea prima un portale nell’editor itinerari.</p>}
            {trips.map((t) => (
              <div key={t.id} className="flex items-center justify-between gap-2 border-t py-3">
                <label>
                  <input
                    className="mr-2"
                    type="checkbox"
                    checked={selected.includes(t.id)}
                    disabled={shared.includes(t.id) || busy}
                    onChange={(e) =>
                      setSelected(e.target.checked ? [...selected, t.id] : selected.filter((v) => v !== t.id))
                    }
                  />
                  {t.client_name} · {t.destination} · {t.slug}
                </label>
                {shared.includes(t.id) && (
                  <button disabled={busy} className="action-link" onClick={() => send([t.id], true)}>
                    Ritira
                  </button>
                )}
              </div>
            ))}
            <button
              className="btn-send mt-4"
              disabled={!selected.length || busy}
              onClick={() => send(selected, false)}
            >
              Pubblica su Web-App ({selected.length})
            </button>
          </>
        ) : (
          <>
            <p className="mb-4">
              Apri una conversazione per volta. Verifica il destinatario e conferma l’invio in WhatsApp.
            </p>
            {!clients.length && <p>Aggiungi prima i contatti nel CRM.</p>}
            {clients.map((c) => {
              const href = waLink(c.phone || '', brand + ' · ' + message)
              return (
                <div key={c.id} className="flex flex-wrap justify-between gap-2 border-t py-3">
                  {c.name} · {c.phone}
                  {href ? (
                    <a className="btn-send" href={href} target="_blank" rel="noreferrer">
                      Apri WhatsApp ↗
                    </a>
                  ) : (
                    <span>Numero da completare</span>
                  )}
                </div>
              )
            })}
          </>
        )}
      </dialog>
    </>
  )
  function send(ids: string[], remove: boolean) {
    start(async () => {
      try {
        const msg = await shareOffer(agency, offer, ids, remove)
        if (msg) return void toast.error(msg)
        setSelected([])
        toast.success(remove ? 'Offerta ritirata' : 'Offerta pubblicata')
        ref.current?.close()
      } catch {
        toast.error('Verifica la connessione e riprova.')
      }
    })
  }
}
