import { DeskHome } from '@/components/dashboard/desk-home'
import { staffContext } from '@/lib/staff'
export default async function Dashboard() {
  const staff = await staffContext()
  if (!staff) return null
  const { agency: a, db } = staff
  const [clients, trips, replies, stops] = await Promise.all([
    db.from('vd_clients').select('id,name,email,phone').eq('agency_id', a.id).order('name'),
    db
      .from('trips')
      .select('id,destination,client_name,start:data->trip->>start')
      .eq('agency_id', a.id)
      .order('created_at', { ascending: false }).limit(3),
    db.from('vd_pending_replies').select('request_id', { count: 'exact', head: true }).eq('agency_id', a.id),
    db.from('vd_stops').select('trip_id,day').eq('agency_id', a.id).order('day'),
  ])
  const dates = new Map<string,string>()
  for (const stop of stops.data ?? []) if (!dates.has(stop.trip_id)) dates.set(stop.trip_id, stop.day)
  return (
    <DeskHome
      key={a.id}
      agency={a.id}
      brand={{
        name: a.name,
        color: a.primaryColor,
        logo: a.logoUrl,
        website: a.profile?.website,
        email: a.profile?.email,
        whatsapp: a.profile?.whatsapp,
      }}
      replies={replies.count ?? 0}
      clients={clients.data ?? []}
      trips={(trips.data ?? []).map(t => ({
        id: t.id, destination: t.destination, client_name: t.client_name,
        date: dates.get(t.id) || (typeof t.start === 'string' ? t.start : ''),
      }))}
      unavailable={!!(clients.error || trips.error || stops.error || replies.error)}
    />
  )
}
