import { STAFF_TRIP_COLUMNS, staffTripFromRow, type StaffTripRow } from '@/lib/trips'
import { EditorShare } from '@/components/dashboard/editor-share'
import { itDate } from '@/lib/desk'
import { BrandLogo } from '@/components/brand-logo'
import Link from 'next/link'
import { staffContext } from '@/lib/staff'
import { RecordForm } from '@/components/dashboard/record-form'
import { Field, choices, failure, Row, Title } from '@/components/dashboard/fields'
type Stop = { id: string; title: string; kind: string; at_time: string; day: string; details: string }
export default async function Editor({ params }: { params: Promise<{ id: string }> }) {
  const s = await staffContext()
  if (!s) return null
  const { id } = await params,
    agency = s.agency.id
  const [trip, stops, docs] = await Promise.all([
    s.db.from('trips').select(STAFF_TRIP_COLUMNS).eq('agency_id', agency).eq('id', id).single<StaffTripRow>(),
    s.db
      .from('vd_stops')
      .select('*')
      .eq('agency_id', agency)
      .eq('trip_id', id)
      .order('day')
      .order('at_time')
      .returns<Stop[]>(),
    s.db.from('vd_documents').select('id,filename').eq('agency_id', agency).eq('trip_id', id),
  ])
  if (!trip.data || !stops.data || !docs.data) return failure
  const scope = { agency, trip: id }
  function form(t?: Stop) {
    return (
      <RecordForm {...scope} kind="stops" id={t?.id} label={t ? 'Modifica tappa' : 'Aggiungi tappa'}>
        <Field label="Data" type="date" name="day" value={t?.day} />
        <Field label="Ora locale" type="time" name="at_time" value={t?.at_time.slice(0, 5)} />
        <Field
          label="Tipo"
          name="kind"
          options={choices(
            'Volo|Hotel|Transfer|Bus|Treno|Nave|Crociera|Autonoleggio|Escursione|Visita guidata|Ristorante|Attività|Assistenza',
          )}
          value={t?.kind}
        />
        <Field label="Titolo" name="title" value={t?.title} />
        <Field label="Dettagli e indicazioni" name="details" optional type="area" value={t?.details} />
      </RecordForm>
    )
  }
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="grid min-w-0 gap-4">
        <Link href="/dashboard/itinerari">← Viaggi e condivisione QR</Link>
        <Title>{trip.data.destination}</Title>
        <p>
          {trip.data.client_name} · {trip.data.slug}
        </p>
        <p className="text-sm text-muted-foreground">
          Le modifiche salvate saranno visibili al viaggiatore alla prossima sincronizzazione. Verifica il
          destinatario prima di allegare documenti.
        </p>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-serif text-3xl">Programma</h2>
          {form()}
        </div>
        {!stops.data.length && <p>Inserisci la prima tappa del viaggio.</p>}
        {stops.data.map((t) => (
          <Row key={JSON.stringify(t)}>
            <div className="mr-auto">
              <strong>
                {itDate(t.day)} · {t.at_time.slice(0, 5)} · {t.kind}
              </strong>
              <h3 className="font-serif text-2xl">{t.title}</h3>
              <p className="whitespace-pre-line">{t.details}</p>
            </div>
            {form(t)}
            <RecordForm {...scope} kind="stops" id={t.id} label="Elimina tappa" remove />
          </Row>
        ))}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-serif text-3xl">Documenti e voucher</h2>
          <RecordForm {...scope} kind="documents" label="Allega PDF">
            <label>
              PDF fino a 5 MB
              <input className="block w-full py-4" type="file" name="pdf" accept="application/pdf" required />
            </label>
          </RecordForm>
        </div>
        {docs.data.map((d) => (
          <Row key={d.id}>
            {d.filename}
            <RecordForm {...scope} kind="documents" id={d.id} remove label="Elimina PDF" />
          </Row>
        ))}
        <EditorShare trip={staffTripFromRow(trip.data)} />
      </div>
      <aside className="phone" aria-label="Anteprima Web-App">
        <div className="grid gap-2 p-5 text-white" style={{ background: s.agency.primaryColor }}>
          <small>ANTEPRIMA WEB-APP · DATI SALVATI</small>
          <div className="flex items-center gap-2">
            <BrandLogo name={s.agency.name} logoUrl={s.agency.logoUrl} />
            {s.agency.name}
          </div>
          <strong className="text-2xl">{trip.data.destination}</strong>
          <span>{trip.data.client_name}</span>
        </div>
        <div className="grid gap-3 p-4">
          <h2 className="text-base font-bold">Programma dell’agenzia</h2>
          {!stops.data.length && <p>Le tappe appariranno qui dopo il salvataggio.</p>}
          {stops.data.map((t, i) => (
            <div className="border-t pt-3 wrap-anywhere" key={t.id}>
              {stops.data![i - 1]?.day !== t.day && <p className="mb-2 font-semibold">{itDate(t.day)}</p>}
              <small style={{ color: s.agency.primaryColor }}>
                {t.at_time.slice(0, 5)} · {t.kind}
              </small>
              <p className="font-bold">{t.title}</p>
              <p className="whitespace-pre-line">{t.details}</p>
            </div>
          ))}
          {!!docs.data.length && <strong>Documenti e voucher</strong>}
          {docs.data.map((d) => (
            <span className="wrap-anywhere" key={d.id}>
              ↓ {d.filename}
            </span>
          ))}
          {s.agency.emergencyPhone && <p>Assistenza · {s.agency.emergencyPhone}</p>}
        </div>
      </aside>
    </div>
  )
}
