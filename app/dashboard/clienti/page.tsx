import Link from 'next/link'
import { staffContext } from '@/lib/staff'
import { RecordForm } from '@/components/dashboard/record-form'
import { Field, choices, failure, Row, Title } from '@/components/dashboard/fields'
type Client = { id: string; name: string; phone: string; email: string; notes: string }
type RequestRow = {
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
export default async function CRM({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const s = await staffContext()
  if (!s) return null
  const agency = s.agency.id
  const [clients, requests, offers, trips] = await Promise.all([
    s.db.from('vd_clients').select('*').eq('agency_id', agency).order('name').returns<Client[]>(),
    s.db
      .from('vd_requests')
      .select('*')
      .eq('agency_id', agency)
      .order('created_at', { ascending: false })
      .returns<RequestRow[]>(),
    s.db.from('vd_offers').select('id,title,departure,destination').eq('agency_id', agency),
    s.db.from('trips').select('id,destination,client_name,slug').eq('agency_id', agency),
  ])
  if (!clients.data || !requests.data || !offers.data || !trips.data) return failure
  const q = String((await searchParams).q ?? '')
    .trim()
    .toLowerCase()
  function contact(c?: Client) {
    return (
      <RecordForm kind="clients" label={c ? 'Modifica cliente' : 'Nuovo cliente'} agency={agency} id={c?.id}>
        <Field label="Nome cliente" name="name" value={c?.name} max={80} />
        <p>Inserisci almeno un recapito.</p>
        <Field label="Email" name="email" type="email" optional value={c?.email} />
        <Field label="Telefono" name="phone" optional value={c?.phone} />
        <Field label="Note interne" type="area" name="notes" optional value={c?.notes} />
      </RecordForm>
    )
  }
  function deal(c: Client, r?: RequestRow) {
    return (
      <RecordForm kind="requests" label={r ? 'Modifica pratica' : 'Nuova richiesta'} agency={agency} id={r?.id}>
        <input type="hidden" name="client_id" value={c.id} />
        <strong>{c.name}</strong>
        <Field label="Destinazione e periodo" name="subject" value={r?.subject} />
        <Field
          label="Offerta"
          name="offer_id"
          optional
          options={(offers.data ?? []).map((o) => [o.id, o.title + ' · ' + o.departure])}
          value={r?.offer_id}
        />
        <Field label="Partecipanti" type="number" name="people" value={r?.people ?? 2} />
        <Field label="Preventivo totale (€)" name="amount" type="number" optional value={r?.amount} />
        <Field
          name="status"
          label="Stato"
          options={choices('Richiesta|Preventivo|Confermata|Persa')}
          value={r?.status ?? 'Richiesta'}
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
        <Field name="notes" label="Note interne" type="area" optional value={r?.notes} />
      </RecordForm>
    )
  }
  const rows = clients.data.filter((c) => [c.name, c.phone, c.email].join(' ').toLowerCase().includes(q))
  return (
    <div className="grid gap-5">
      <Title>CRM clienti e portali</Title>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <form>
          <input
            type="search"
            aria-label="Cerca cliente"
            name="q"
            defaultValue={q}
            className="rounded-xl border p-2"
            placeholder="Nome, email o telefono"
          />
          <button className="ml-3">Cerca</button>
        </form>
        {contact()}
      </div>
      <p className="text-sm">Conferma la pratica per creare il portale o collegarne uno esistente.</p>
      {!rows.length && <p>Nessun cliente trovato.</p>}
      {rows.map((c) => (
        <Row key={JSON.stringify(c)}>
          <div className="w-full">
            <div className="flex flex-wrap items-center gap-3">
              <div className="mr-auto">
                <h2 className="font-serif text-3xl">{c.name}</h2>
                {c.email} {c.phone}
                <p>{c.notes}</p>
              </div>
              {contact(c)}
              {deal(c)}
            </div>
            {requests.data
              .filter((r) => r.client_id === c.id)
              .map((r) => (
                <div key={JSON.stringify(r)} className="mt-5 flex flex-wrap items-center gap-3 border-t pt-4">
                  <p className="mr-auto">
                    <b>{r.status}</b> · {r.subject} · {r.people} persone · € {r.amount ?? '—'}
                  </p>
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
                      <p>Il link e il QR saranno disponibili nell’editor itinerari. Nessun invio automatico.</p>
                    </RecordForm>
                  )}
                  {deal(c, r)}
                </div>
              ))}
          </div>
        </Row>
      ))}
    </div>
  )
}
