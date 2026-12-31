import { ClientForm, type Client } from '@/components/dashboard/client-form'
import { matchesClient, groupRequests, stages } from '@/lib/crm'
import { isMatis } from '@/lib/matis'
import { ProposalEditor } from '@/components/dashboard/proposal-editor'
import { QuoteFields } from '@/components/dashboard/quote-fields'
import { portalFields, secureUrl, expiry, itDate } from '@/lib/desk'
import Link from 'next/link'
import { staffContext } from '@/lib/staff'
import { RecordForm } from '@/components/dashboard/record-form'
import { Field, choices, failure } from '@/components/dashboard/fields'
type RequestRow = {
  payment: string
  id: string
  client_id: string
  subject: string
  amount: number
  people: number
  notes: string
  trip_id: string
  offer_id: string
  status: string
}
export type Filters = { q?: string; offerta?: string; stato?: string; risposte?: string; conferma?: string }
export async function CRM({
  proposalsOnly = false,
  searchParams,
}: {
  searchParams: Promise<Filters>
  proposalsOnly?: boolean
}) {
  const s = await staffContext()
  if (!s) return null
  const agency = s.agency.id
  const [clients, requests, offers, trips, proposals, replies] = await Promise.all([
    s.db.from('vd_clients').select('*').eq('agency_id', agency).order('name').returns<Client[]>(),
    s.db
      .from('vd_requests')
      .select('*')
      .eq('agency_id', agency)
      .order('created_at', { ascending: false })
      .returns<RequestRow[]>(),
    s.db
      .from('vd_offers')
      .select('id,title,departure,destination,price,description,photo,highlights,expires')
      .eq('agency_id', agency),
    s.db.from('trips').select('id,destination,client_name,slug').eq('agency_id', agency),
    s.db.from('vd_proposals').select('request_id,token,body').eq('agency_id', agency),
    s.db.from('vd_proposal_replies').select('request_id,token,decision,message,replied_at')
      .eq('agency_id', agency).order('replied_at', { ascending: false }),
  ])
  if (!clients.data || !requests.data || !offers.data || !trips.data) return failure
  const params = await searchParams
  const q = String(params.q ?? '').trim()
  const stage = stages.includes(params.stato ?? '') ? String(params.stato) : ''
  const digital = params.conferma === '1' && stage === 'Preventivo'
  const selectedOffer = params.offerta
  const picked = offers.data.find((o) => o.id === selectedOffer)
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Rome' }).format(new Date())
  function deal(c: Client, r?: RequestRow) {
    return (
      <RecordForm
        kind="requests"
        label={r ? 'Modifica pratica' : 'Nuova richiesta'}
        agency={agency}
        id={r?.id}
      >
        <input type="hidden" name="client_id" value={c.id} />
        <strong>{c.name}</strong>
        {r && proposals.data?.some((p) => p.request_id === r.id) && (
          <p>Modificare stato, offerta, oggetto, partecipanti o totale revoca il link della proposta.</p>
        )}
        <QuoteFields
          offers={offers.data ?? []}
          editing={Boolean(r)}
          initial={r ?? { people: 2, offer_id: picked?.id }}
        />
        <Field
          name="status"
          label="Stato"
          options={choices(stages.join('|'))}
          value={r?.status ?? (picked ? 'Preventivo' : 'Richiesta')}
        />
        <Field
          label="Portale per pratica confermata"
          name="trip_id"
          optional
          options={(trips.data ?? [])
            .filter((t) => !(requests.data ?? []).some((x) => x.trip_id === t.id && x.id !== r?.id))
            .map((t) => [t.id, t.client_name + ' · ' + t.destination + ' · ' + t.slug])}
          value={r?.trip_id}
        />
        <Field
          name="payment"
          label="Pagamento"
          options={choices('Da saldare|Acconto|Pagato|Rimborsato')}
          optional
          value={r?.payment}
        />
        <Field name="notes" label="Note interne" type="area" optional value={r?.notes} />
      </RecordForm>
    )
  }
  const current = new Map(proposals.data?.map(p => [p.request_id, p.token]))
  const pending = new Set(replies.data?.filter(d => current.get(d.request_id) === d.token).map(d => d.request_id))
  const onlyReplies = params.risposte === '1'
  const root = proposalsOnly ? '/dashboard/proposte' : '/dashboard/clienti'
  const answered = new Set(replies.data?.map(d => d.request_id))
  const filtered = requests.data.filter(r =>
    (!proposalsOnly || r.status === 'Preventivo' || current.has(r.id) || answered.has(r.id)) &&
    (!onlyReplies || pending.has(r.id)))
  const grouped = groupRequests(filtered, stage)
  const rows = clients.data.filter((c) => matchesClient(c, q) && ((!proposalsOnly && !stage && !onlyReplies) || grouped.has(c.id)))
  return (
    <div className="matis-crm grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold tracking-tight">{digital ? 'Richiedi conferma digitale' : proposalsOnly ? 'CRM proposte' : 'CRM clienti'}</h1>
        {proposalsOnly ? <Link className="btn-primary" href="/dashboard/clienti">Apri anagrafica clienti</Link> : <ClientForm agency={agency} />}
      </div>
      {digital && (
        <p className="rounded-xl bg-sky-50 p-4 text-sky-950">
          Scegli un preventivo e verifica programma, servizi e totale prima di condividere il link.{' '}
          <Link className="underline" href="/dashboard/clienti">Apri il CRM per creare una pratica</Link>
        </p>
      )}
      {replies.error ? <p role="alert">Risposte digitali non disponibili.</p> : (pending.size > 0 || onlyReplies) && (
        <Link className="rounded-xl bg-sky-50 p-3 text-sky-900" href={onlyReplies ? root : root+'?risposte=1'}>
          {onlyReplies ? (proposalsOnly ? 'Tutte le proposte' : 'Mostra tutti i clienti') : 'Risposte da gestire · ' + pending.size}
        </Link>
      )}
      <div className="grid gap-3">
        {picked && (
          <p className="mb-4 rounded-lg bg-sky-50 p-3">
            Offerta selezionata · <b>{picked.title}</b> — Scegli “Nuova richiesta” per il cliente.{' '}
            <Link className="underline" href="/dashboard/clienti">
              Deseleziona
            </Link>
          </p>
        )}
        <form className="crm-filter" key={JSON.stringify([q, stage])}>
          {digital && <input type="hidden" name="conferma" value="1" />}
          {onlyReplies && <input type="hidden" name="risposte" value="1" />}
          {picked && <input name="offerta" type="hidden" value={picked.id} />}
          <input
            type="search"
            name="q"
            aria-label="Cerca cliente"
            defaultValue={q}
            placeholder="Nome, email o telefono"
          />
          <select name="stato" aria-label="Stato pratica" defaultValue={stage}>
            <option value="">Tutti gli stati</option>
            {stages.map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
          <button className="btn-primary">Cerca</button>
          {(q || stage) && (
            <Link
              className="action-link"
              href={picked ? '/dashboard/clienti?offerta=' + picked.id : root}
            >
              Azzera filtri
            </Link>
          )}
        </form>
        <p className="text-sm text-slate-600">
          {rows.length === 1 ? '1 cliente' : rows.length + ' clienti'} · {stage || (proposalsOnly ? 'Preventivi e proposte digitali' : 'Tutte le pratiche')}
        </p>
      </div>
      <div className="crm-card">
        <table className="crm-table">
          <thead>
            <tr>
              {['Cliente', 'Contatti', 'Pratiche e stato', 'Azioni'].map((l) => (
                <th key={l}>{l}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {!rows.length && (
              <tr>
                <td colSpan={4}>
                  {proposalsOnly ? 'Nessuna proposta trovata. Crea un preventivo dal CRM clienti.' : clients.data.length
                    ? 'Nessun cliente corrisponde ai filtri.'
                    : 'Aggiungi il primo cliente con “Nuovo cliente”.'}
                </td>
              </tr>
            )}
            {rows.map((c) => {
              const deals = grouped.get(c.id) ?? []
              const validity = expiry(c.passport_expiry, today)
              return (
                <tr key={JSON.stringify(c)}>
                  <td>
                    <strong>{c.name}</strong>
                    <p>{c.segment}</p>
                    {validity && (
                      <small className={validity === 'Valido' ? 'text-slate-500' : 'text-amber-800'}>
                        Passaporto · {itDate(c.passport_expiry)} · {validity}
                      </small>
                    )}
                    {c.notes && (
                      <details>
                        <summary>Note</summary>
                        <p className="max-w-52 wrap-anywhere">{c.notes}</p>
                      </details>
                    )}
                  </td>
                  <td>
                    {c.phone}
                    <p className="max-w-48 wrap-anywhere">{c.email}</p>
                  </td>
                  <td>
                    {!deals.length && 'Nessuna pratica'}
                    {deals.map((r) => (
                      <div className="grid gap-2 border-b py-2 last:border-0" key={JSON.stringify(r)}>
                        <div className="flex justify-between gap-3">
                          <span>
                            {r.subject} · {r.people} pers. · € {r.amount ?? '—'}
                          </span>
                          <strong
                            className={
                              'rounded-md px-2 py-1 text-xs ' +
                              (r.payment === 'Pagato'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-900')
                            }
                          >
                            {r.status} {r.payment && ' · ' + r.payment}
                          </strong>
                        </div>
                        {replies.data?.filter(d => d.request_id === r.id).map(d => {
                          const active = current.get(r.id) === d.token
                          const accepted = d.decision === 'accepted'
                          const label = (accepted ? 'Proposta accettata' : 'Modifiche richieste') + ' · ' +
                            new Date(d.replied_at).toLocaleString('it-IT', { timeZone: 'Europe/Rome' })
                          const note = d.message && <p className="max-w-sm whitespace-pre-wrap wrap-anywhere">{d.message}</p>
                          if (!active) return <details key={d.token}><summary>Storico · {label}</summary>{note}</details>
                          return (
                            <div key={d.token} className="grid gap-2 rounded-lg bg-sky-50 p-3 text-sky-950">
                              <strong>{label}</strong>
                              {note}
                              {accepted && (proposals.data?.find(p => p.token === d.token)?.body.expires < today
                                ? <p>Proposta scaduta. Aggiorna il preventivo.</p>
                                : <RecordForm kind="confirmation" id={r.id} agency={agency} label="Conferma e crea portale">
                                    <input type="hidden" name="token" value={d.token} />
                                    <strong>{c.name} · {r.subject} · € {r.amount}</strong>
                                    <Field label="Destinazione" name="destination" max={60}
                                      value={offers.data?.find(o => o.id === r.offer_id)?.destination} />
                                    <p>Verifica la disponibilità prima di salvare. Il link alla proposta verrà revocato. Potrai condividere il portale dall’itinerario.</p>
                                  </RecordForm>)}
                            </div>
                          )
                        })}
                        <div className="flex flex-wrap items-center gap-2">
                          {r.trip_id && (
                            <Link className="underline" href={'/dashboard/itinerari/' + r.trip_id}>
                              Apri itinerario
                            </Link>
                          )}
                          {!r.trip_id && r.status === 'Confermata' && (
                            <RecordForm kind="portals" id={r.id} agency={agency} label="Crea portale">
                              <strong>{c.name}</strong>
                              <Field
                                label="Destinazione"
                                name="destination"
                                max={60}
                                value={offers.data?.find((o) => o.id === r.offer_id)?.destination}
                              />
                              <p>
                                Il link e il QR saranno disponibili nell’editor itinerari. Nessun invio
                                automatico.
                              </p>
                            </RecordForm>
                          )}
                          {r.status === 'Preventivo' &&
                            (r.amount == null ? (
                              <small>Inserisci il totale per preparare la proposta.</small>
                            ) : proposals.error ? (
                              <small>Link digitali non disponibili.</small>
                            ) : (
                              <ProposalEditor
                                key={r.id + String(digital)}
                                digital={digital}
                                request={{ id: r.id, people: r.people, subject: r.subject, amount: r.amount }}
                                agency={agency}
                                phone={c.phone}
                                email={c.email}
                                today={today}
                                offer={offers.data?.find((o) => o.id === r.offer_id)}
                                saved={proposals.data?.find((p) => p.request_id === r.id)}
                                brand={{
                                  name: s.agency.name,
                                  logo: s.agency.logoUrl,
                                  color: s.agency.primaryColor,
                                  email: s.agency.profile?.email,
                                  whatsapp: s.agency.profile?.whatsapp,
                                  website: s.agency.profile?.website,
                                }}
                              />
                            ))}
                          {deal(c, r)}
                        </div>
                      </div>
                    ))}
                  </td>
                  <td>
                    <div className="grid gap-2">
                      <ClientForm agency={agency} client={c} />
                      {deal(c)}
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {(!isMatis(s.agency.name) ||
        Object.keys(portalFields).some((k) => secureUrl(s.agency.portals?.[k]))) && (
        <>
          <h2 className="mb-3 text-base font-bold">Portali operativi</h2>
          <div className="portals-grid">
            {Object.entries(portalFields).map(([k, label]) => {
              const url = secureUrl(s.agency.portals?.[k])
              return url ? (
                <a className="portal-card" href={url} target="_blank" rel="noreferrer" key={k}>
                  {label} ↗
                </a>
              ) : isMatis(s.agency.name) ? null : s.admin ? (
                <Link key={k} className="portal-card" href="/dashboard/branding#fornitori">
                  {label}
                  <small>Configura</small>
                </Link>
              ) : (
                <span className="portal-card" key={k}>
                  {label} · Non configurato
                </span>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}
