import { DeskHome } from '@/components/dashboard/desk-home'
import { staffContext } from '@/lib/staff'
export default async function Dashboard() {
  const staff = await staffContext()
  if (!staff) return null
  const { agency: a, db } = staff
  const [clients, requests, trips, replies, stops] = await Promise.all([
    db.from('vd_clients').select('id,name,email,phone').eq('agency_id', a.id),
    db
      .from('vd_requests')
      .select('id,subject,people,amount,client_id')
      .eq('agency_id', a.id)
      .eq('status', 'Preventivo')
      .order('created_at', { ascending: false }),
    db
      .from('trips')
      .select('id,destination,client_name,start:data->trip->>start')
      .eq('agency_id', a.id)
      .order('created_at', { ascending: false }).limit(3),
    db.from('vd_pending_replies').select('request_id', { count: 'exact', head: true }).eq('agency_id', a.id),
    db.from('vd_stops').select('trip_id,day').eq('agency_id', a.id).order('day'),
  ])
  const contacts = new Map(clients.data?.map(c => [c.id, c]))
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
      requests={(requests.data ?? []).map(r => ({
        ...r, client: contacts.get(r.client_id)?.name ?? 'Cliente',
        phone: contacts.get(r.client_id)?.phone, email: contacts.get(r.client_id)?.email,
      }))}
      trips={(trips.data ?? []).map(t => ({
        id: t.id, destination: t.destination, client_name: t.client_name,
        date: dates.get(t.id) || (typeof t.start === 'string' ? t.start : ''),
      }))}
      unavailable={!!(clients.error || requests.error || trips.error || stops.error || replies.error)}
    />
  )
}
