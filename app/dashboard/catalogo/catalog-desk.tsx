'use client'
import { useRef, useState } from 'react'
import { Search, SlidersHorizontal } from 'lucide-react'
import { QuoteFields } from '@/components/dashboard/quote-fields'
import { categories, euros, filterOffers, stateOf, states, type Offer } from '@/lib/catalog'
import { itDate } from '@/lib/desk'
import Link from 'next/link'
import { Share } from './share'
import { RecordForm } from '@/components/dashboard/record-form'
import { Field, choices } from '@/components/dashboard/fields'

type Props = {
  initial: Offer[]
  initialCategory?: string
  today: string
  agency: string
  brand: string
  preview?: boolean
  clients: { id: string; name: string; phone: string | null }[]
  trips: { id: string; client_name: string; destination: string; slug: string }[]
  shares: { offer_id: string; trip_id: string }[]
}

function ExampleQuote({ offer }: { offer: Offer }) {
  const ref = useRef<HTMLDialogElement>(null)
  return (
    <>
      <button className="underline" onClick={() => ref.current?.showModal()}>
        Simula preventivo →
      </button>
      <dialog
        ref={ref}
        className="m-auto w-[min(94vw,32rem)] rounded-2xl bg-white p-6 backdrop:bg-black/50"
        aria-label="Simula preventivo"
      >
        <h2 className="text-xl font-bold mb-4">Simula preventivo</h2>
        <QuoteFields offers={[offer]} initial={{ offer_id: offer.id, people: 2 }} />
        <button className="btn-primary mt-4" onClick={() => ref.current?.close()}>
          Chiudi
        </button>
      </dialog>
    </>
  )
}

export function CatalogDesk({
  initial,
  initialCategory = '',
  today,
  agency,
  brand,
  preview = false,
  clients,
  trips,
  shares,
}: Props) {
  const [examples, setExamples] = useState(initial)
  const data = preview ? examples : initial
  const [cat, category] = useState(initialCategory)
  const [query, search] = useState('')
  const [statusFilter, filter] = useState('')
  const [order, sort] = useState('departure')
  const visible = filterOffers(data, today, query, cat, statusFilter, order)
  function clear() {
    search('')
    category('')
    filter('')
    sort('departure')
  }
  function saveExample(data: FormData) {
    const str = (key: string) => String(data.get(key) ?? '').trim()
    if (str('expires') > str('departure')) return 'La scadenza deve precedere o coincidere con la partenza.'
    if (str('days') && (+str('days') < 1 || +str('days') > 365))
      return 'La durata deve essere tra 1 e 365 giorni.'
    if (str('photo') && !str('photo').startsWith('https://')) return 'Usa una foto HTTPS.'
    const offer: Offer = {
      id: str('id') || crypto.randomUUID(),
      title: str('title'),
      destination: str('destination'),
      category: str('category'),
      days: Number(str('days')) || null,
      description: str('description'),
      photo: str('photo'),
      highlights: str('highlights'),
      price: Number(str('price')),
      seats: str('seats') ? Number(str('seats')) : null,
      departure: str('departure'),
      expires: str('expires'),
      status: str('status'),
    }
    setExamples((rows) => [offer, ...rows.filter((row) => row.id !== offer.id)])
    clear()
    return ''
  }
  function form(o?: Offer, copy = false) {
    return (
      <RecordForm
        label={o ? (copy ? 'Duplica' : 'Modifica') : 'Nuova offerta'}
        kind="offers"
        onPreview={preview ? saveExample : undefined}
        agency={agency}
        id={copy ? undefined : o?.id}
      >
        <Field name="title" label="Titolo" value={copy ? ('Copia · ' + o?.title).slice(0, 120) : o?.title} />
        <Field name="destination" label="Destinazione" value={o?.destination} />
        <Field
          name="category"
          label="Categoria"
          options={choices(categories.join('|'))}
          value={o?.category ?? (cat || 'Altro')}
        />
        <Field name="days" label="Durata in giorni (1–365)" type="number" optional value={o?.days} />
        <Field name="highlights" label="In evidenza" optional value={o?.highlights} />
        {copy && <p>Verrà creata una nuova offerta indipendente.</p>}
        <Field
          name="description"
          label="Programma, luogo di ritrovo e servizi inclusi"
          type="area"
          value={o?.description}
        />
        <Field name="photo" label="URL foto HTTPS" type="url" max={2000} optional value={o?.photo} />
        <div className="grid grid-cols-2 gap-3">
          <Field name="price" type="number" label="Quota a persona (€)" value={o?.price} />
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
  return (
    <div>
      <div className="catalog-heading">
        <h1>Catalogo promozioni</h1>
        {form()}
      </div>
      <div className="catalog-tools">
        <div className="catalog-search">
          <label>
            <Search size={17} aria-hidden />
            <input
              type="search"
              aria-label="Cerca offerte"
              placeholder="Cerca viaggio, destinazione o servizio"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          </label>
          <select aria-label="Stato offerta" value={statusFilter} onChange={(e) => filter(e.target.value)}>
            <option value="">Tutti gli stati</option>
            {states.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <select aria-label="Ordina offerte" value={order} onChange={(e) => sort(e.target.value)}>
            <option value="departure">Prima partenza</option>
            <option value="expiry">Prima scadenza</option>
            <option value="price">Prezzo crescente</option>
          </select>
        </div>
        <div className="category-pills">
          {['', ...categories].map((c) => (
            <button
              type="button"
              className={'cat-pill ' + (cat === c ? 'active' : '')}
              key={c}
              aria-pressed={cat === c}
              onClick={() => category(c)}
            >
              {c || 'Tutte'}
            </button>
          ))}
        </div>
      </div>
      <div className="catalog-count">
        <span role="status">
          {visible.length} di {data.length} offerte
        </span>
        {(cat || query || statusFilter || order !== 'departure') && (
          <button onClick={clear}>
            <SlidersHorizontal size={14} /> Azzera filtri
          </button>
        )}
      </div>
      {!visible.length && (
        <div className="catalog-empty">
          <h2>{data.length ? 'Nessuna offerta corrisponde alla ricerca' : 'Crea la prima offerta'}</h2>
          {data.length ? (
            <button className="underline" onClick={clear}>
              Mostra tutte
            </button>
          ) : (
            <p>Con “Nuova offerta” puoi preparare una bozza con programma, date e quota a persona.</p>
          )}
        </div>
      )}
      <div className="promo-grid">
        {visible.map((o) => {
          const status = stateOf(o, today)
          const shared = shares.filter((x) => x.offer_id === o.id).map((x) => x.trip_id)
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
                  <span className="offer-status" data-status={status}>
                    {status}
                  </span>
                </div>
                <strong>{o.highlights || o.destination}</strong>
              </div>
              <div className="promo-body">
                <div>
                  <h2 className="promo-title">{o.title}</h2>
                  <p className="text-xs font-semibold mb-2">{o.destination}</p>
                  {o.description.length > 190 ? (
                    <details className="promo-desc">
                      <summary className="cursor-pointer">Leggi programma e inclusioni</summary>
                      <p className="whitespace-pre-line mt-2">{o.description}</p>
                    </details>
                  ) : (
                    <p className="promo-desc whitespace-pre-line">{o.description}</p>
                  )}
                  <p className="mb-4 text-xs">
                    {itDate(o.departure)} ·{' '}
                    {o.seats == null ? 'Posti da verificare' : o.seats === 1 ? '1 posto' : o.seats + ' posti'}{' '}
                    · Scade il {itDate(o.expires)}
                  </p>
                </div>
                <div className="promo-footer">
                  <div className="w-full">
                    <span className="promo-price">{euros(o.price)}</span> a persona
                  </div>
                  {form(o)}
                  {form(o, true)}
                  {!preview && (status === 'Pubblicata' || shared.length > 0) && (
                    <Share
                      key={shared.join()}
                      agency={agency}
                      brand={brand}
                      offer={o.id}
                      message={[
                        o.title,
                        o.destination,
                        itDate(o.departure),
                        '€ ' + o.price + ' a persona',
                        o.description,
                      ].join(' · ')}
                      clients={status === 'Pubblicata' ? clients : []}
                      trips={status === 'Pubblicata' ? trips : trips.filter((t) => shared.includes(t.id))}
                      shared={shared}
                    />
                  )}
                  {preview ? (
                    <ExampleQuote offer={o} />
                  ) : (
                    <Link className="underline" href={'/dashboard/clienti?offerta=' + o.id}>
                      Prepara preventivo →
                    </Link>
                  )}
                </div>
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}
