'use server'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { STAFF_COOKIE, staffSession } from '@/lib/staff'

export async function switchAgency(form: FormData) {
  const id = String(form.get('agency'))
  const session = await staffSession()
  if (!session?.choices.some((m) => m.agency_id === id)) throw new Error('Agenzia non disponibile')
  const jar = await cookies()
  jar.set(STAFF_COOKIE, id, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
  })
  redirect('/dashboard')
}

export async function leaveAgency() {
  const jar = await cookies()
  jar.delete(STAFF_COOKIE)
  redirect('/dashboard')
}

export async function newAgency(_: string, form: FormData) {
  const session = await staffSession()
  if (!session?.platform) return 'Operazione riservata al Super Admin.'
  const name = String(form.get('name') ?? '').trim()
  if (name.length < 2 || name.length > 80) return 'Inserisci un nome tra 2 e 80 caratteri.'
  if (session.choices.some((c) => c.name.trim().toLowerCase() === name.toLowerCase()))
    return 'Questa agenzia è già presente.'
  const { data, error } = await session.db.rpc('vd_new_agency', { p_name: name })
  if (error || !data) return 'Creazione non riuscita. Controlla l’elenco e riprova.'
  const jar = await cookies()
  jar.set(STAFF_COOKIE, data, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
  })
  redirect('/dashboard/branding')
}
