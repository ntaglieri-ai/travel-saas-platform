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
  if (body?.action !== 'read') return reply(400)
  const { data, error } = await db.rpc('get_trip_bundle_by_token', { p_token: token })
  if (error) return reply(503)
  if (!data) return reply(401)
  const { clientName, destination, tagline, coverUrl } = data
  return reply(200, { clientName, destination, tagline, coverUrl, data: data.data })
}
