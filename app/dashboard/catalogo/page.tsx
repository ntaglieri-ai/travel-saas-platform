import Link from 'next/link'
import { Share } from './share'
import { categories, itDate } from '@/lib/desk'
import { staffContext } from '@/lib/staff'
import { RecordForm } from '@/components/dashboard/record-form'
import { Field, choices, failure, Row, Title } from '@/components/dashboard/fields'
type Offer = {
  category: string
  days: number
  highlights: string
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
export default async function Catalog({ searchParams }: { searchParams: Promise<{ cat?: string }> }) {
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
  const cat = (await searchParams).cat || ''
  const [clients, trips, shares] = await Promise.all([
    s.db.from('vd_clients').select('id,name,phone').eq('agency_id', agency).order('name'),
    s.db.from('trips').select('id,client_name,destination,slug').eq('agency_id', agency),
    s.db.from('vd_shares').select('offer_id,trip_id').eq('agency_id', agency),
  ])
  if (clients.error || trips.error || shares.error) return failure
  function form(o?: Offer, copy = false) {
    return (
      <RecordForm
        label={o ? (copy ? 'Personalizza' : 'Modifica') : 'Nuova offerta'}
        kind="offers"
        agency={agency}
        id={copy ? undefined : o?.id}
      >
        <Field name="title" label="Titolo" value={copy ? ('Copia · ' + o?.title).slice(0, 120) : o?.title} />
        <Field name="destination" label="Destinazione" value={o?.destination} />
        <Field
          name="category"
          label="Categoria"
          options={choices(categories.join('|'))}
          value={o?.category ?? 'Altro'}
        />
        <Field name="days" label="Durata in giorni (1–365)" type="number" optional value={o?.days} />
        <Field name="highlights" label="In evidenza" optional value={o?.highlights} />
        {copy && <p>Verrà creata una nuova offerta indipendente.</p>}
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
          value={copy ? 'Bozza' : (o?.status ?? 'Bozza')}
        />
      </RecordForm>
    )
  }
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Rome' }).format(new Date())
  return (
    <div>
      <div className="filter-bar">
        <div className="category-pills">
          {['', ...categories].map((c, i) => (
            <Link
              className={'cat-pill ' + (cat === c ? 'active' : '')}
              key={c}
              href={c ? '/dashboard/catalogo?cat=' + encodeURIComponent(c) : '/dashboard/catalogo'}
            >
              {['Tutti i pacchetti', '🏝️ Mare & Relax', '⛩️ Tour & Cultura', '🏙️ Capitali & Weekend', 'Altro'][i]}
            </Link>
          ))}
        </div>
        {form()}
      </div>
      <div className="promo-grid">
        {!data.some((o) => !cat || o.category === cat) && <p>Nessun pacchetto in questa categoria.</p>}
        {data
          .filter((o) => !cat || o.category === cat)
          .map((o) => {
            const status =
              o.status !== 'Pubblicata'
                ? o.status
                : o.expires < today
                  ? 'Scaduta'
                  : o.seats === 0
                    ? 'Esaurita'
                    : o.status
            const shared = shares.data!.filter((x) => x.offer_id === o.id).map((x) => x.trip_id)
            return (
              <article className="promo-card" key={JSON.stringify(o)}>
                <div className="promo-banner relative isolate overflow-hidden bg-slate-800">
                  {o.photo?.startsWith('https://') && (
                    <img
                      alt=""
                      src={o.photo}
                      className="absolute inset-0 -z-10 size-full object-cover opacity-60"
                    />
                  )}
                  <div className="flex justify-between gap-2 text-xs font-semibold uppercase">
                    <span>
                      {o.category} {o.days ? ' · ' + o.days + ' giorni' : ''}
                    </span>
                    <span>{status}</span>
                  </div>
                  <strong>{o.highlights || o.destination}</strong>
                </div>
                <div className="promo-body">
                  <div>
                    <h2 className="promo-title">{o.title}</h2>
                    <p className="promo-desc whitespace-pre-line">{o.description}</p>
                    <p className="mb-4 text-xs">
                      {itDate(o.departure)} · {o.seats ?? '—'} posti · Scade il {itDate(o.expires)}
                    </p>
                  </div>
                  <div className="promo-footer">
                    <div className="w-full">
                      <span className="promo-price">€ {o.price.toLocaleString('it-IT')}</span> a persona
                    </div>
                    {form(o)}
                    {form(o, true)}
                    {(status === 'Pubblicata' || shared.length > 0) && (
                      <Share
                        key={shared.join()}
                        agency={agency}
                        brand={s.agency.name}
                        offer={o.id}
                        message={[
                          o.title,
                          o.destination,
                          itDate(o.departure),
                          '€ ' + o.price + ' a persona',
                          o.description,
                        ].join(' · ')}
                        clients={status === 'Pubblicata' ? clients.data! : []}
                        trips={
                          status === 'Pubblicata' ? trips.data! : trips.data!.filter((t) => shared.includes(t.id))
                        }
                        shared={shared}
                      />
                    )}
                    <Link className="underline" href={'/dashboard/clienti?offerta=' + o.id}>
                      Usa per un preventivo →
                    </Link>
                  </div>
                </div>
              </article>
            )
          })}
      </div>
    </div>
  )
}
