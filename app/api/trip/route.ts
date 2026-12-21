import { NextRequest, NextResponse } from 'next/server'
import { getServerSupabase } from '@/lib/supabase-server'
import { tripScope } from '@/lib/trip-session'
import { isTripToken, TRIP_TOKEN_COOKIE } from '@/lib/trip-token'

const reply = (status: number, body: unknown = null) =>
  NextResponse.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } })

export async function POST(request: NextRequest) {
  const token = request.cookies.get(TRIP_TOKEN_COOKIE)?.value
  if (!isTripToken(token)) return reply(401)
  if (request.headers.get('x-trip-scope') !== tripScope(token)) return reply(409)
  const db = getServerSupabase()
  if (!db) return reply(503)
  const body = await request.json().catch(() => null)
  if (body?.action === 'save' && body.data?.version === 2) {
    const { data, error } = await db.rpc('save_trip_by_token', { p_token: token, p_data: body.data })
    if (error) return reply(503)
    if (data === true) return reply(200)
    // A failed save alone cannot establish revocation. Keep pending edits on transient errors.
    const check = await db.rpc('get_trip_bundle_by_token', { p_token: token })
    return !check.error && check.data === null ? reply(401) : reply(503)
  }
  if (body?.action === 'pdf') {
    if (typeof body.id !== 'string' || !/^[0-9a-f-]{36}$/.test(body.id)) return reply(400)
    const result = await db.rpc('vd_pdf', { p_token: token, p_id: body.id })
    if (result.error || !result.data) return reply(404)
    return new NextResponse(new Uint8Array(Buffer.from(result.data, 'base64')), {
      headers: {
        'Cache-Control': 'private, no-store',
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'attachment; filename="viaggio.pdf"',
      },
    })
  }
  if (body?.action !== 'read') return reply(400)
  const { data, error } = await db.rpc('get_trip_bundle_by_token', { p_token: token })
  if (error) return reply(503)
  if (!data) return reply(401)
  const { clientName, destination, tagline, coverUrl } = data
  const [program, desk] = await Promise.all([
    db.rpc('vd_program', { p_token: token }),
    db.rpc('vd_travel_desk', { p_token: token }),
  ])
  if (program.error && program.error.code !== 'PGRST202') return reply(503)
  return reply(200, {
    program: program.data ? { ...program.data, desk: desk.data } : undefined,
    clientName,
    destination,
    tagline,
    coverUrl,
    data: data.data,
  })
}
