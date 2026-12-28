import Link from 'next/link'
import { DeskHome } from '@/components/dashboard/desk-home'
import { staffContext } from '@/lib/staff'
import type { Offer } from '@/lib/catalog'
export default async function Dashboard() {
  const staff = await staffContext()
  if (!staff) return null
  const { agency: a, db } = staff
  const [offers, requests, trips, replies] = await Promise.all([
    db.from('vd_offers').select('*').eq('agency_id', a.id).order('departure').returns<Offer[]>(),
    db
      .from('vd_requests')
      .select('id,subject,people,amount,offer_id')
      .eq('agency_id', a.id)
      .eq('status', 'Preventivo')
      .order('created_at', { ascending: false }),
    db
      .from('trips')
      .select('id,destination,client_name')
      .eq('agency_id', a.id)
      .order('created_at', { ascending: false }),
    db.from('vd_pending_replies').select('request_id', { count: 'exact', head: true }).eq('agency_id', a.id),
  ])
  return (
    <>
    {!!replies.count && (
      <Link href="/dashboard/clienti?risposte=1" className="block rounded-xl bg-sky-50 p-3 font-medium text-sky-900">
        Risposte alle proposte da gestire · {replies.count} → Apri CRM
      </Link>
    )}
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
      offers={offers.data || []}
      requests={requests.data || []}
      trips={trips.data || []}
      unavailable={!!(offers.error || requests.error || trips.error)}
    />
    </>
  )
}
