import { CalendarClock, CalendarSearch, Luggage } from 'lucide-react'
import type { Metadata } from 'next'
import { TripsSection } from '@/components/dashboard/trips-section'
import { staffContext } from '@/lib/staff'
import { STAFF_TRIP_COLUMNS, staffTripFromRow, tripStatus, type StaffTripRow } from '@/lib/trips'

export const metadata: Metadata = { title: 'Editor itinerari' }

/** Today in Italy, as `YYYY-MM-DD`, to tell upcoming trips from past ones. */
const todayInItaly = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' }).format(new Date())

export default async function DashboardPage() {
  const staff = await staffContext()
  if (!staff) return null
  const supabase = staff.db
  const { data: rows, error } = supabase
    ? await supabase
        .from('trips')
        .select(STAFF_TRIP_COLUMNS)
        .eq('agency_id', staff.agency.id)
        .order('created_at', { ascending: false })
    : { data: null, error: null }
  if (error) console.error('[dashboard] trips query failed:', error.message)

  const trips = ((rows ?? []) as StaffTripRow[]).map(staffTripFromRow)
  const { data: stops } = await supabase
    .from('vd_stops')
    .select('trip_id,day')
    .eq('agency_id', staff.agency.id)
    .order('day')
  const byId = new Map(trips.map((t) => [t.id, t]))
  for (const stop of stops ?? []) {
    const t = byId.get(stop.trip_id)
    if (!t) continue
    if (!t.start || t.start > stop.day) t.start = stop.day
    if (!t.end || t.end < stop.day) t.end = stop.day
  }
  const today = todayInItaly()
  const statuses = trips.map((trip) => tripStatus(trip, today))
  const active = statuses.filter((status) => status === 'ongoing' || status === 'upcoming').length
  const unplanned = statuses.filter((status) => status === 'unplanned').length

  const stats = [
    { label: 'Viaggi attivi', value: active, hint: 'In corso o in partenza', icon: CalendarClock },
    { label: 'Da pianificare', value: unplanned, hint: 'Date ancora da definire', icon: CalendarSearch },
    { label: 'Viaggi totali', value: trips.length, hint: 'Creati dalla tua agenzia', icon: Luggage },
  ]

  return (
    <div className="flex flex-col gap-10">
      <div className="rise-in flex flex-col gap-3">
        <p className="text-xs font-medium tracking-[0.24em] text-accent uppercase">Gestionale</p>
        <h1 className="font-serif text-5xl leading-none text-balance sm:text-6xl">Editor itinerari</h1>
        <p className="max-w-xl text-sm leading-relaxed text-muted-foreground text-pretty">
          Crea un viaggio per ogni cliente e invialo con il link privato o il QR: si apre sul suo telefono come
          un’app, con il tuo marchio.
        </p>
      </div>

      <dl className="rise-in grid gap-4 [animation-delay:80ms] sm:grid-cols-3">
        {stats.map(({ label, value, hint, icon: Icon }) => (
          <div key={label} className="flex flex-col gap-3 rounded-3xl border bg-card p-5">
            <dt className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <Icon className="size-4 text-accent" aria-hidden="true" />
              {label}
            </dt>
            <dd className="flex flex-col gap-1">
              <span className="font-serif text-5xl leading-none tabular-nums">{value}</span>
              <span className="text-xs text-muted-foreground">{hint}</span>
            </dd>
          </div>
        ))}
      </dl>

      {error ? (
        <p className="rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive" role="alert">
          Non è stato possibile caricare i viaggi. Ricarica la pagina tra qualche istante.
        </p>
      ) : (
        <TripsSection admin={staff.admin} key={staff.agency.id} initialTrips={trips} today={today} />
      )}
    </div>
  )
}
