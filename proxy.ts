import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { isTripToken, TRIP_LINK_PARAM, TRIP_TOKEN_COOKIE, TRIP_TOKEN_MAX_AGE } from '@/lib/trip-token'

export async function proxy(request: NextRequest) {
  if (request.nextUrl.pathname === '/') return rememberTripLink(request)
  return refreshStaffSession(request)
}

/**
 * `/?viaggio=<code>` is the link the agency sends to a traveller: keep the code in a cookie
 * and drop it from the address bar, so it is not left in history or shared screenshots.
 */
function rememberTripLink(request: NextRequest) {
  const token = request.nextUrl.searchParams.get(TRIP_LINK_PARAM)
  if (token === null) return NextResponse.next()

  const clean = request.nextUrl.clone()
  clean.searchParams.delete(TRIP_LINK_PARAM)
  const response = NextResponse.redirect(clean)
  if (isTripToken(token)) {
    response.cookies.set(TRIP_TOKEN_COOKIE, token, {
      path: '/',
      maxAge: TRIP_TOKEN_MAX_AGE,
      sameSite: 'lax',
      secure: request.nextUrl.protocol === 'https:',
    })
  }
  return response
}

/**
 * Keeps the Supabase auth session fresh on the staff pages and sends signed-out visitors
 * from /settings to /login.
 */
async function refreshStaffSession(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) return NextResponse.next()

  let response = NextResponse.next({ request })
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (toSet) => {
        for (const { name, value } of toSet) request.cookies.set(name, value)
        response = NextResponse.next({ request })
        for (const { name, value, options } of toSet) response.cookies.set(name, value, options)
      },
    },
  })

  // getUser() validates the token with Supabase and refreshes it when needed.
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user && request.nextUrl.pathname.startsWith('/settings')) {
    const login = request.nextUrl.clone()
    login.pathname = '/login'
    login.search = `?next=${encodeURIComponent(request.nextUrl.pathname)}`
    return NextResponse.redirect(login)
  }

  return response
}

export const config = {
  matcher: ['/', '/settings/:path*', '/login', '/auth/:path*'],
}
