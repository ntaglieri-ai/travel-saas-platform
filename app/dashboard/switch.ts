'use server'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { STAFF_COOKIE, staffSession } from '@/lib/staff'

export async function switchAgency(form: FormData) {
  const id = String(form.get('agency'))
  const session = await staffSession()
  if (!session?.choices.some(m => m.agency_id === id)) throw new Error('Agenzia non disponibile')
  const jar = await cookies()
  jar.set(STAFF_COOKIE, id, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/' })
  redirect('/dashboard')
}
