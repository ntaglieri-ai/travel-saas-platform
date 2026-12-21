import { staffContext } from '@/lib/staff'
import { RecordForm } from '@/components/dashboard/record-form'
import { Field, choices, failure, Row, Title } from '@/components/dashboard/fields'
type Offer = {
  id: string
  title: string
  description: string
  photo: string
  departure: string
  expires: string
  destination: string
  price: number
  seats: number
  status: string
}
export default async function Catalog() {
  const s = await staffContext()
  if (!s) return null
  const agency = s.agency.id
  const { data, error } = await s.db
    .from('vd_offers')
    .select('*')
    .eq('agency_id', agency)
    .order('departure')
    .returns<Offer[]>()
  if (error) return failure
  function form(o?: Offer) {
    return (
      <RecordForm label={o ? 'Modifica offerta' : 'Nuova offerta'} kind="offers" agency={agency} id={o?.id}>
        <Field name="title" label="Titolo" value={o?.title} />
        <Field name="destination" label="Destinazione" value={o?.destination} />
        <Field name="description" label="Programma e inclusioni" type="area" value={o?.description} />
        <Field name="photo" label="URL foto HTTPS" type="url" max={2000} optional value={o?.photo} />
        <div className="grid grid-cols-2 gap-3">
          <Field name="price" type="number" label="Quota (€)" value={o?.price} />
          <Field name="seats" type="number" label="Posti" optional value={o?.seats} />
          <Field name="departure" type="date" label="Partenza" value={o?.departure} />
          <Field name="expires" type="date" label="Scadenza" value={o?.expires} />
        </div>
        <Field
          name="status"
          label="Stato nel catalogo interno"
          options={choices('Bozza|Pubblicata|Archiviata')}
          value={o?.status ?? 'Bozza'}
        />
      </RecordForm>
    )
  }
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Rome' }).format(new Date())
  return (
    <div className="grid gap-5">
      <Title>Catalogo promozioni</Title>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p>Catalogo interno · Nessun invio al sito web.</p>
        {form()}
      </div>
      {!data.length && <p>Crea la prima offerta per associarla a una richiesta.</p>}
      {data.map((o) => (
        <Row key={JSON.stringify(o)}>
          <div className="flex-1">
            <small className="uppercase tracking-wider text-accent">
              {o.status === 'Pubblicata'
                ? o.expires < today
                  ? 'Scaduta'
                  : o.seats === 0
                    ? 'Esaurita'
                    : o.status
                : o.status}{' '}
              · {o.destination}
            </small>
            <h2 className="font-serif text-3xl">{o.title}</h2>
            <p>
              {o.departure} · € {o.price} · {o.seats ?? '—'} posti · Scade il {o.expires}
            </p>
            <details className="mt-2">
              <summary>Programma</summary>
              <p className="whitespace-pre-line">{o.description}</p>
              {o.photo?.startsWith('https://') && (
                <a href={o.photo} target="_blank" rel="noreferrer">
                  Apri foto ↗
                </a>
              )}
            </details>
          </div>
          {form(o)}
        </Row>
      ))}
    </div>
  )
}
