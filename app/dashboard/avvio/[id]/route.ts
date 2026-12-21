import { staffSession, STAFF_COOKIE } from '@/lib/staff'
import { NextResponse } from 'next/server'
import { identityId } from '@/lib/identity'
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = identityId((await params).id)
  const s = await staffSession()
  if (!id || !s?.choices.some((c) => c.agency_id === id))
    return new Response('Accesso non disponibile per questo account.', { status: 403 })
  if (s.member && s.member.agency_id !== id)
    return new Response('È aperta un’altra agenzia. Esci dal gestionale prima di continuare.', { status: 409 })
  const url = new URL('/dashboard', request.url)
  const res = new NextResponse(null, { status: 303, headers: { Location: '/dashboard' } })
  res.cookies.set(STAFF_COOKIE, id, {
    httpOnly: true,
    secure: url.protocol === 'https:',
    sameSite: 'lax',
    path: '/',
  })
  res.headers.set('Cache-Control', 'private, no-store')
  return res
}
