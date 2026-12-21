'use server'
import { staffContext } from '@/lib/staff'
import { revalidatePath } from 'next/cache'
export async function shareOffer(agency: string, offer: string, ids: string[], remove: boolean) {
  const s = await staffContext()
  if (
    !s ||
    s.agency.id !== agency ||
    !Array.isArray(ids) ||
    !ids.length ||
    ids.length > 100 ||
    ids.some((id) => !/^[a-f0-9-]{36}$/.test(id))
  )
    return 'Seleziona fino a 100 portali della stessa agenzia.'
  if (!remove) {
    const { data } = await s.db
      .from('vd_offers')
      .select('status,seats,expires')
      .eq('agency_id', agency)
      .eq('id', offer)
      .single()
    const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Rome' }).format(new Date())
    if (!data || data.status !== 'Pubblicata' || data.seats === 0 || data.expires < today)
      return 'L’offerta non è disponibile.'
  }
  const db = s.db.from('vd_shares')
  const { error } = remove
    ? await db.delete().eq('agency_id', agency).eq('offer_id', offer).in('trip_id', ids)
    : await db.insert(ids.map((trip_id) => ({ agency_id: agency, offer_id: offer, trip_id })))
  if (error) return 'Impossibile aggiornare le condivisioni. Ricarica il catalogo.'
  revalidatePath('/dashboard/catalogo')
  return ''
}
