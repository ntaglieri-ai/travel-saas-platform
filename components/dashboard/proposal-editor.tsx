'use client'
import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { ProposalCard, type Proposal, type Brand } from '@/app/proposta/card'
import { publish } from '@/app/proposta/actions'
import { ProposalPhoto } from './proposal-photo'
import { ProposalLock } from './proposal-lock'
import { prepareProposal, confirmSharing, validPrice } from '@/lib/proposal-fields'
import { ProposalShare } from './proposal-share'
import { quote, type Offer } from '@/lib/catalog'

type Saved = { token: string; body: Omit<Proposal, 'brand'>; request_id: string }
type Props = {
  digital?: boolean
  brand: Brand
  today: string
  offer?: Partial<Offer>
  saved?: Saved
  agency?: string
  phone?: string | null
  email?: string | null
  request?: { id: string; people: number; amount: number; subject: string }
}
export function ProposalEditor({ digital = false, brand, today, offer, saved, agency, phone, email, request }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const router = useRouter()
  const [origin, setOrigin] = useState('')
  const [locked, lock] = useState(!!request)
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
  const fields = [
    ['title', 'Titolo'],
    ['program', 'Programma'],
    ['included', 'Servizi inclusi · uno per riga'],
    ['excluded', 'Esclusioni e supplementi'],
    ['expires', 'Valida fino al'],
  ] as const
  async function save(revoke = false) {
    if (!agency || !request || busy) return
    const { body, missing } = prepareProposal(draft)
    if (!revoke && (!validPrice(draft.amount) || !confirmSharing(missing))) return
    setBusy(true)
    setMsg('')
    try {
      const result = await publish(agency, request.id, revoke ? null : body)
      if (result.error) throw new Error()
      setToken(result.token || undefined)
      if (!revoke) {
        setDraft(body)
        lock(true)
      }
      setSnapshot(revoke ? '' : JSON.stringify(body))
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
          lock(!!request)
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
          {request && <ProposalLock locked={locked} busy={busy} toggle={() => lock(!locked)} />}
          <button onClick={() => ref.current?.close()}>Chiudi ×</button>
        </div>
        <div className="grid items-start gap-6 p-5 md:grid-cols-2">
          <form noValidate
            className={(mobile ? 'hidden' : 'grid') + ' gap-4 md:grid'}
            onSubmit={(e) => {
              e.preventDefault()
              if (!token || dirty || draft.expires < today) save()
            }}
          >
            <p className="text-sm">
              {request
                ? 'Chiunque abbia il link potrà leggere questa proposta. Evita dati personali. Le note interne restano nel CRM.'
                : 'Esempio temporaneo. Modifica i dettagli per vedere la proposta che riceverebbe il cliente.'}
            </p>
            <fieldset disabled={busy || locked} className="grid min-w-0 gap-3">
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
              <ProposalPhoto title={draft.title} value={draft.photo || ''} onChange={photo => setDraft({ ...draft, photo })} />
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
                      value={draft[key] || ''}
                      onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
                    />
                  ) : (
                    <input
                      className="min-w-0 rounded-lg border bg-white p-2"
                      type={key === 'expires' ? 'date' : 'text'}
                      min={key === 'expires' ? today : undefined}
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
                {token && (dirty || draft.expires < today) && (
                  <p>
                    {draft.expires < today ? 'Verifica la scadenza. ' : ''}Creare un nuovo link disattiva il
                    precedente.
                  </p>
                )}
                {!validPrice(draft.amount) && <p role="status">Inserisci un totale maggiore di zero nella pratica.</p>}
                {(!token || dirty || draft.expires < today) && <button type="submit" className="btn-primary" disabled={busy || !validPrice(draft.amount)}>
                  {token ? 'Aggiorna e condividi' : draft.confirmation ? 'Condividi proposta' : 'Condividi programma'}
                </button>}
                {token && (
                  <>
                    {validPrice(draft.amount) && !busy && !dirty && draft.expires >= today && (
                      <ProposalShare key={link} link={link} title={draft.title} agency={brand.name}
                        confirmation={!!draft.confirmation} phone={phone} email={email} />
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
