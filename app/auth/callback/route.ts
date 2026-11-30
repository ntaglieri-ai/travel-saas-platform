import type { EmailOtpType } from '@supabase/supabase-js'
import { NextResponse, type NextRequest } from 'next/server'
import { createSessionClient, safeNextPath } from '@/lib/supabase-session'

/** Landing page of the confirmation email: turns the link into a session, then continues. */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl
  const next = safeNextPath(searchParams.get('next'))
  const code = searchParams.get('code')
  const tokenHash = searchParams.get('token_hash')
  const type = searchParams.get('type') as EmailOtpType | null

  const supabase = await createSessionClient()
  if (supabase) {
    const { error } = code
      ? await supabase.auth.exchangeCodeForSession(code)
      : tokenHash && type
        ? await supabase.auth.verifyOtp({ token_hash: tokenHash, type })
        : { error: new Error('missing code') }
    if (!error) return NextResponse.redirect(new URL(next, origin))
  }

  const login = new URL('/login', origin)
  login.searchParams.set('error', 'link')
  return NextResponse.redirect(login)
}
