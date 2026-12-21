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
    s.db.from('trips').select('client_name,destination,slug').eq('agency_id', agency).eq('id', id).single(),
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
          options={choices('Volo|Hotel|Transfer|Treno|Nave|Escursione|Attività|Assistenza')}
          value={t?.kind}
        />
        <Field label="Titolo" name="title" value={t?.title} />
        <Field label="Dettagli e indicazioni" name="details" optional type="area" value={t?.details} />
      </RecordForm>
    )
  }
  return (
    <div className="grid gap-5">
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
              {t.day} · {t.at_time.slice(0, 5)} · {t.kind}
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
    </div>
  )
}
