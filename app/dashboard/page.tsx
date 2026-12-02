import { CalendarClock, CalendarSearch, Luggage } from 'lucide-react'
import type { Metadata } from 'next'
import { TripsSection } from '@/components/dashboard/trips-section'
import { AGENCY_ID } from '@/lib/agency'
import { createSessionClient } from '@/lib/supabase-session'
import { STAFF_TRIP_COLUMNS, staffTripFromRow, tripStatus, type StaffTripRow } from '@/lib/trips'

export const metadata: Metadata = { title: 'I miei Viaggi' }

/** Today in Italy, as `YYYY-MM-DD`, to tell upcoming trips from past ones. */
const todayInItaly = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' }).format(new Date())

export default async function DashboardPage() {
  // The layout has already checked the session and the membership.
  const supabase = await createSessionClient()
  const { data: rows, error } = supabase
    ? await supabase
        .from('trips')
        .select(STAFF_TRIP_COLUMNS)
        .eq('agency_id', AGENCY_ID)
        .order('created_at', { ascending: false })
    : { data: null, error: null }
  if (error) console.error('[dashboard] trips query failed:', error.message)

  const trips = ((rows ?? []) as StaffTripRow[]).map(staffTripFromRow)
  const today = todayInItaly()
  const statuses = trips.map((trip) => tripStatus(trip, today))
  const active = statuses.filter((status) => status === 'ongoing' || status === 'upcoming').length
  const unplanned = statuses.filter((status) => status === 'unplanned').length

  const stats = [
    { label: 'Viaggi attivi', value: active, hint: 'In corso o in partenza', icon: CalendarClock },
    { label: 'Da pianificare', value: unplanned, hint: 'Il cliente non ha ancora le date', icon: CalendarSearch },
    { label: 'Viaggi totali', value: trips.length, hint: 'Creati dalla tua agenzia', icon: Luggage },
  ]

  return (
    <div className="flex flex-col gap-10">
      <div className="rise-in flex flex-col gap-3">
        <p className="text-xs font-medium tracking-[0.24em] text-accent uppercase">Gestionale</p>
        <h1 className="font-serif text-5xl leading-none text-balance sm:text-6xl">I miei Viaggi</h1>
        <p className="max-w-xl text-sm leading-relaxed text-muted-foreground text-pretty">
          Crea un viaggio per ogni cliente e invialo con il link privato o il QR: si apre sul suo telefono come un’app,
          con il tuo marchio.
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
        <TripsSection initialTrips={trips} today={today} />
      )}
    </div>
  )
}
