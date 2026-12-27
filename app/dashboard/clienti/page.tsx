import { isMatis } from '@/lib/matis'
import { ProposalEditor } from '@/components/dashboard/proposal-editor'
import { QuoteFields } from '@/components/dashboard/quote-fields'
import { portalFields, secureUrl, expiry, itDate } from '@/lib/desk'
import Link from 'next/link'
import { staffContext } from '@/lib/staff'
import { RecordForm } from '@/components/dashboard/record-form'
import { Field, choices, failure, Row, Title } from '@/components/dashboard/fields'
type Client = {
  passport_expiry: string
  segment: string
  id: string
  name: string
  phone: string
  email: string
  notes: string
}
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
export default async function CRM({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; offerta?: string }>
}) {
  const s = await staffContext()
  if (!s) return null
  const agency = s.agency.id
  const [clients, requests, offers, trips, proposals] = await Promise.all([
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
  ])
  if (!clients.data || !requests.data || !offers.data || !trips.data) return failure
  const q = String((await searchParams).q ?? '')
    .trim()
    .toLowerCase()
  const selectedOffer = (await searchParams).offerta
  const picked = offers.data.find((o) => o.id === selectedOffer)
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Rome' }).format(new Date())
  function contact(c?: Client) {
    return (
      <RecordForm kind="clients" label={c ? 'Modifica cliente' : 'Nuovo cliente'} agency={agency} id={c?.id}>
        <Field label="Nome cliente" name="name" value={c?.name} max={80} />
        <p>Inserisci almeno un recapito.</p>
        <Field label="Email" name="email" type="email" optional value={c?.email} />
        <Field label="Telefono" name="phone" optional value={c?.phone} />
        <Field
          name="segment"
          label="Tipologia cliente"
          options={choices('Individuale|Coppia|Famiglia|Gruppo|Azienda')}
          optional
          value={c?.segment}
        />
        <Field
          name="passport_expiry"
          label="Scadenza passaporto"
          type="date"
          optional
          value={c?.passport_expiry}
        />
        <Field label="Note interne" type="area" name="notes" optional value={c?.notes} />
      </RecordForm>
    )
  }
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
          options={choices('Richiesta|Preventivo|Confermata|Persa')}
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
  const rows = clients.data.filter((c) => [c.name, c.phone, c.email].join(' ').toLowerCase().includes(q))
  return (
    <div className="grid gap-5">
      <div>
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
        {picked && (
          <p className="mb-4 rounded-lg bg-sky-50 p-3">
            Offerta selezionata · <b>{picked.title}</b> — Scegli “Nuova richiesta” per il cliente.{' '}
            <Link className="underline" href="/dashboard/clienti">
              Deseleziona
            </Link>
          </p>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold">Clienti e pratiche</h2>
          <form>
            {picked && <input name="offerta" type="hidden" value={picked.id} />}
            <input
              type="search"
              name="q"
              aria-label="Cerca cliente"
              defaultValue={q}
              className="rounded-lg border bg-white p-2"
              placeholder="Nome, email o telefono"
            />
            <button className="ml-2 action-link">Cerca</button>
          </form>
          {contact()}
        </div>
      </div>
      <div className="crm-card">
        <table className="crm-table">
          <thead>
            <tr>
              {['Cliente', 'Contatto', 'Viaggio attivo', 'Stato', 'Azioni'].map((l) => (
                <th key={l}>{l}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {!rows.length && (
              <tr>
                <td colSpan={5}>Nessun cliente trovato.</td>
              </tr>
            )}
            {rows.map((c) => {
              const deals = requests.data!.filter((r) => r.client_id === c.id)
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
                  <td colSpan={2}>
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
                                key={r.id}
                                request={{ id: r.id, people: r.people, subject: r.subject, amount: r.amount }}
                                agency={agency}
                                phone={c.phone}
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
                      {contact()}
                      {deal(c)}
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
