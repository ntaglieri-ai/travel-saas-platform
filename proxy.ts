import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { isTripToken, setTripCookie, TRIP_APP_PATH, TRIP_LINK_PARAM, TRIP_TOKEN_COOKIE } from '@/lib/trip-token'

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  if (pathname === '/') return rememberTripLink(request)
  if (pathname === '/viaggio') return guardTripApp(request)
  return refreshStaffSession(request)
}

/**
 * `/?viaggio=<code>` is the link the agency sends to a traveller: keep the code in a cookie,
 * drop it from the address bar (history, screenshots) and open the app at /viaggio.
 */
function rememberTripLink(request: NextRequest) {
  const token = request.nextUrl.searchParams.get(TRIP_LINK_PARAM)
  if (token === null) return NextResponse.next()

  const target = request.nextUrl.clone()
  target.searchParams.delete(TRIP_LINK_PARAM)
  if (isTripToken(token)) target.pathname = TRIP_APP_PATH
  const response = NextResponse.redirect(target)
  if (isTripToken(token)) setTripCookie(response, token, request.nextUrl.protocol === 'https:')
  return response
}

/** Without a trip on this phone, /viaggio has nothing to show: send the visitor to the portal. */
function guardTripApp(request: NextRequest) {
  if (isTripToken(request.cookies.get(TRIP_TOKEN_COOKIE)?.value)) return NextResponse.next()
  const portal = request.nextUrl.clone()
  portal.pathname = '/'
  portal.search = ''
  return NextResponse.redirect(portal)
}

/**
 * Keeps the Supabase auth session fresh on the staff pages and sends signed-out visitors
 * from /dashboard to /login.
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

  if (!user && isStaffPath(request.nextUrl.pathname)) {
    const login = request.nextUrl.clone()
    login.pathname = '/login'
    login.search = `?next=${encodeURIComponent(request.nextUrl.pathname)}`
    return NextResponse.redirect(login)
  }

  return response
}

const isStaffPath = (pathname: string) => pathname.startsWith('/dashboard') || pathname.startsWith('/settings')

export const config = {
  matcher: ['/', '/viaggio', '/dashboard/:path*', '/settings/:path*', '/login', '/auth/:path*'],
}
