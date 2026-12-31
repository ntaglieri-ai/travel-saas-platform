'use client'
import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { ProposalCard, type Proposal, type Brand } from '@/app/proposta/card'
import { publish } from '@/app/proposta/actions'
import { waLink } from '@/lib/desk'
import { quote, type Offer } from '@/lib/catalog'

type Saved = { token: string; body: Omit<Proposal, 'brand'>; request_id: string }
type Props = {
  digital?: boolean
  brand: Brand
  today: string
  offer?: Partial<Offer>
  saved?: Saved
  agency?: string
  phone?: string
  request?: { id: string; people: number; amount: number; subject: string }
}
export function ProposalEditor({ digital = false, brand, today, offer, saved, agency, phone, request }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const router = useRouter()
  const [origin, setOrigin] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [token, setToken] = useState(saved?.token)
  const [mobile, setMobile] = useState(false)
  const [draft, setDraft] = useState<Proposal>({
    title: request?.subject || offer?.title || '',
    program: offer?.description || '',
    included: offer?.highlights || '',
    excluded: '',
    photo: offer?.photo || '',
    expires: offer?.expires || new Date(Date.parse(today) + 7 * 86400000).toISOString().slice(0, 10),
    people: request?.people ?? 2,
    amount: request?.amount ?? Number(quote(offer?.price ?? 0, 2)),
    ...saved?.body,
    confirmation: digital || saved?.body.confirmation === true,
    brand,
  })
  const [snapshot, setSnapshot] = useState(saved?.body ? JSON.stringify({ ...draft, confirmation: saved.body.confirmation === true }) : '')
  const dirty = snapshot !== JSON.stringify(draft)
  const link = origin + '/proposta#' + token
  const wa = waLink(phone || '', 'Ecco la proposta di ' + brand.name + ' per il tuo viaggio: ' + link)
  const fields = [
    ['title', 'Titolo'],
    ['photo', 'Foto di copertina (URL HTTPS)'],
    ['program', 'Programma'],
    ['included', 'Servizi inclusi · uno per riga'],
    ['excluded', 'Esclusioni e supplementi'],
    ['expires', 'Valida fino al'],
  ] as const
  async function save(revoke = false) {
    if (!agency || !request || busy) return
    setBusy(true)
    setMsg('')
    try {
      const result = await publish(agency, request.id, revoke ? null : draft)
      if (result.error) throw new Error()
      setToken(result.token || undefined)
      setSnapshot(revoke ? '' : JSON.stringify(draft))
      setMsg(revoke ? 'Link revocato.' : 'Link creato. Nessun messaggio inviato.')
      router.refresh()
    } catch {
      setMsg('Operazione non riuscita. Verifica pratica, scadenza e connessione.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <button
        className="underline"
        onClick={() => {
          setOrigin(location.origin)
          ref.current?.showModal()
        }}
      >
        {digital ? 'Prepara conferma digitale' : request ? (token ? 'Gestisci proposta' : 'Prepara proposta') : 'Simula preventivo →'}
      </button>
      <dialog
        ref={ref}
        aria-label="Proposta di viaggio"
        className="m-auto w-[min(96vw,62rem)] rounded-2xl bg-slate-50 text-slate-900 backdrop:bg-slate-950/60"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b bg-white px-5 py-4">
          <strong>{request ? 'Proposta digitale' : 'Simula preventivo'}</strong>
          <button className="underline md:hidden" onClick={() => setMobile(!mobile)}>
            {mobile ? 'Modifica' : 'Anteprima'}
          </button>
          <button onClick={() => ref.current?.close()}>Chiudi ×</button>
        </div>
        <div className="grid items-start gap-6 p-5 md:grid-cols-2">
          <form
            className={(mobile ? 'hidden' : 'grid') + ' gap-4 md:grid'}
            onSubmit={(e) => {
              e.preventDefault()
              save()
            }}
          >
            <p className="text-sm">
              {request
                ? 'Chiunque abbia il link potrà leggere questa proposta. Evita dati personali. Le note interne restano nel CRM.'
                : 'Esempio temporaneo. Modifica i dettagli per vedere la proposta che riceverebbe il cliente.'}
            </p>
            <fieldset disabled={busy} className="grid min-w-0 gap-3">
              {request && (
                <label className="grid gap-1 text-sm font-medium">
                  Risposta del cliente
                  <select className="rounded-lg border bg-white p-2" value={draft.confirmation ? 'yes' : 'no'}
                    onChange={e => setDraft({ ...draft, confirmation: e.target.value === 'yes' })}>
                    <option value="no">Solo consultazione</option>
                    <option value="yes">Accettazione o richiesta di modifiche</option>
                  </select>
                  {draft.confirmation && <small>Chiunque abbia il link potrà rispondere una volta.</small>}
                </label>
              )}
              <div className="grid grid-cols-2 gap-3">
                <label>
                  Partecipanti
                  <input
                    className="block w-full rounded-lg border bg-white p-2"
                    type="number"
                    min={1}
                    required
                    readOnly={!!request}
                    value={draft.people || ''}
                    onChange={(e) => {
                      const people = Number(e.target.value)
                      setDraft({ ...draft, people, amount: Number(quote(offer?.price ?? 0, people)) })
                    }}
                  />
                </label>
                <label>
                  Totale (€)
                  <input
                    className="block w-full rounded-lg border bg-white p-2"
                    type="number"
                    min={0}
                    step="0.01"
                    required
                    readOnly={!!request}
                    value={draft.amount}
                    onChange={(e) => setDraft({ ...draft, amount: Number(e.target.value) })}
                  />
                </label>
              </div>
              {request && <small>Modifica partecipanti e totale nella pratica.</small>}
              {fields.map(([key, label]) => (
                <label key={key} className="grid gap-1 text-sm font-medium">
                  {label}
                  {key === 'program' && draft.confirmation && (
                    <small>Inizia ogni giornata con “Giorno 1”, “Giorno 2” e così via per creare sezioni espandibili.</small>
                  )}
                  {key === 'program' || key === 'included' || key === 'excluded' ? (
                    <textarea
                      className="rounded-lg border bg-white p-2"
                      rows={key === 'program' ? 5 : 2}
                      maxLength={6000}
                      required={key === 'program'}
                      value={draft[key] || ''}
                      onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
                    />
                  ) : (
                    <input
                      className="min-w-0 rounded-lg border bg-white p-2"
                      type={key === 'expires' ? 'date' : key === 'photo' ? 'url' : 'text'}
                      pattern={key === 'photo' ? 'https://.+' : undefined}
                      min={key === 'expires' ? today : undefined}
                      required={key !== 'photo'}
                      maxLength={key === 'title' ? 150 : 1800}
                      value={draft[key]}
                      onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
                    />
                  )}
                </label>
              ))}
            </fieldset>
            {request && (
              <>
                {token && (
                  <p>
                    {draft.expires < today ? 'Verifica la scadenza. ' : ''}Creare un nuovo link disattiva il
                    precedente.
                  </p>
                )}
                <button type="submit" className="btn-primary" disabled={busy}>
                  {token ? 'Sostituisci link' : draft.confirmation ? 'Crea link di conferma' : 'Crea link alla proposta'}
                </button>
                {token && (
                  <>
                    {!dirty && draft.expires >= today && (
                      <div className="grid gap-3 rounded-xl border bg-white p-4">
                        <input
                          aria-label="Link alla proposta"
                          readOnly
                          value={link}
                          onFocus={(e) => e.target.select()}
                          className="w-full"
                        />
                        <div className="flex flex-wrap gap-4 underline">
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await navigator.clipboard.writeText(link)
                                setMsg('Link copiato')
                              } catch {
                                setMsg('Seleziona e copia il link nel campo.')
                              }
                            }}
                          >
                            Copia link
                          </button>
                          <a href={link} target="_blank" rel="noreferrer">
                            Apri
                          </a>
                          {wa && (
                            <a href={wa} target="_blank" rel="noreferrer">
                              WhatsApp
                            </a>
                          )}
                        </div>
                      </div>
                    )}
                    <button
                      type="button"
                      disabled={busy}
                      className="text-red-700 underline"
                      onClick={() => save(true)}
                    >
                      Revoca link
                    </button>
                  </>
                )}
                <p role="status">{msg}</p>
              </>
            )}
          </form>
          <div className={(mobile ? 'block' : 'hidden') + ' min-w-0 md:block'}>
            <p className="mb-3 text-center text-xs uppercase tracking-widest">Anteprima cliente</p>
            <ProposalCard data={draft} preview />
          </div>
        </div>
      </dialog>
    </>
  )
}
