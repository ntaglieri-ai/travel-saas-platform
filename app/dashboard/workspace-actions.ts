'use server'
import { categories } from '@/lib/catalog'
import { secureUrl } from '@/lib/desk'
import { randomInt } from 'node:crypto'
import { staffContext } from '@/lib/staff'
import { revalidatePath } from 'next/cache'
const fields = {
  offers: [
    'category',
    'days',
    'highlights',
    'title',
    'destination',
    'description',
    'photo',
    'price',
    'seats',
    'departure',
    'expires',
    'status',
  ],
  clients: ['segment', 'passport_expiry', 'name', 'email', 'phone', 'notes'],
  requests: ['payment', 'subject', 'client_id', 'offer_id', 'trip_id', 'people', 'amount', 'notes', 'status'],
  stops: ['day', 'at_time', 'kind', 'title', 'details'],
  documents: [],
  portals: [],
  confirmation: [],
}
export async function saveRecord(form: FormData) {
  const staff = await staffContext()
  const str = (key: string) => String(form.get(key) ?? '').trim()
  const kind = str('kindOf') as keyof typeof fields
  if (!staff || staff.agency.id !== str('agency') || !Object.hasOwn(fields, kind))
    return 'Sessione cambiata. Ricarica la pagina.'
  const db = staff.db,
    agency_id = staff.agency.id,
    id = str('id'),
    trip_id = str('trip')
  if (kind === 'portals' || kind === 'confirmation') {
    const { error } = await db.rpc(kind === 'confirmation' ? 'vd_confirm_proposal' : 'vd_create_portal', {
      ...(kind === 'confirmation' ? { p_token: str('token') } : {}),
      p_agency: agency_id,
      p_request: id,
      p_destination: str('destination'),
      p_pin: String(randomInt(10000)).padStart(4, '0'),
    })
    if (error) return 'Impossibile creare il portale. Verifica lo stato della pratica.'
    revalidatePath('/dashboard', 'layout')
    return ''
  }
  const table = 'vd_' + kind
  const payload: Record<string, string | null> = { agency_id }
  for (const field of fields[kind]) {
    const value = str(field)
    if (value.length > 4000) return 'Testo troppo lungo.'
    payload[field] = value || null
  }
  if (
    kind === 'offers' &&
    payload.days &&
    (!Number.isInteger(Number(payload.days)) || Number(payload.days) < 1 || Number(payload.days) > 365)
  )
    return 'La durata deve essere tra 1 e 365 giorni.'
  if (kind === 'offers') {
    if (!categories.includes(str('category'))) return 'Seleziona la categoria.'
    if (!payload.title || !payload.destination || !payload.description)
      return 'Completa titolo, destinazione e programma.'
    if (payload.photo && !secureUrl(payload.photo)) return 'Usa una foto HTTPS senza credenziali.'
    if (!/^\d{1,8}(?:\.\d{1,2})?$/.test(str('price'))) return 'Quota non valida.'
    if (payload.seats && !/^\d+$/.test(payload.seats)) return 'Indica un numero intero di posti.'
  }
  if (kind === 'offers' && str('expires') > str('departure'))
    return 'La scadenza deve precedere o coincidere con la partenza.'
  if (kind === 'clients' && !payload.email && !payload.phone) return 'Inserisci almeno un recapito.'
  if (kind === 'requests' && payload.trip_id && payload.status !== 'Confermata')
    return 'Collega il portale solo quando la pratica è confermata.'
  const scoped = kind === 'stops' || kind === 'documents'
  if (scoped) payload.trip_id = trip_id
  const remove = str('intent') === 'remove'
  if (remove && (!id || !scoped)) return 'Operazione non ammessa.'
  if (kind === 'documents' && !remove) {
    const file = form.get('pdf')
    if (!(file instanceof File) || file.size > 5242880 || id) return 'Seleziona un PDF fino a 5 MB.'
    const bytes = Buffer.from(await file.arrayBuffer())
    if (bytes.subarray(0, 5).toString() !== '%PDF-') return 'Formato PDF non valido.'
    payload.filename = file.name.slice(0, 160)
    payload.content = '\\x' + bytes.toString('hex')
  }
  const result = await (async () => {
    if (!id) return db.from(table).insert(payload).select('id').single()
    let q = (remove ? db.from(table).delete() : db.from(table).update(payload))
      .eq('agency_id', agency_id)
      .eq('id', id)
    if (scoped) q = q.eq('trip_id', trip_id)
    return q.select('id').single()
  })()
  if (result.error)
    return result.error.code === '23505'
      ? 'Questo portale è già associato a una pratica.'
      : 'Salvataggio non riuscito. Controlla i valori, i permessi e la disponibilità dei dati.'
  revalidatePath('/dashboard', 'layout')
  return ''
}
