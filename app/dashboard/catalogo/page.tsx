import { CatalogDesk } from './catalog-desk'
import { staffContext } from '@/lib/staff'
import { failure } from '@/components/dashboard/fields'
import type { Offer } from '@/lib/catalog'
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
  return (
    <CatalogDesk
      key={agency + cat}
      agency={agency}
      brand={s.agency.name}
      initial={data}
      initialCategory={cat}
      clients={clients.data}
      trips={trips.data}
      shares={shares.data}
      today={new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Rome' }).format(new Date())}
    />
  )
}
