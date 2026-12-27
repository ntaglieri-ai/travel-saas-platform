import { identityId } from './lib/identity'
import { setTripCookie } from '@/lib/trip-session'
import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { isTripToken, TRIP_APP_PATH, TRIP_LINK_PARAM, TRIP_TOKEN_COOKIE } from '@/lib/trip-token'

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const brand = identityId(request.nextUrl.searchParams.get('agenzia'))
  if (
    pathname === '/recupero' ||
    pathname.startsWith('/recupero/') ||
    pathname.startsWith('/icon-') ||
    pathname === '/apple-icon' ||
    pathname === '/manifest.webmanifest' ||
    (pathname === '/' && brand && !request.nextUrl.searchParams.has(TRIP_LINK_PARAM))
  ) {
    const h = new Headers(request.headers)
    h.set('x-vd-shell', brand || (pathname.startsWith('/recupero') ? 'neutral' : 'public'))
    h.set(
      'x-vd-client',
      pathname.startsWith('/recupero')
        ? 'auth'
        : request.nextUrl.searchParams.get('app') === 'desk'
          ? 'desk'
          : 'travel',
    )
    return NextResponse.next({ request: { headers: h } })
  }
  if (
    pathname === '/offline' ||
    pathname === '/proposta' ||
    pathname === '/matis' ||
    pathname.startsWith('/matis/')
  ) {
    const headers = new Headers(request.headers)
    headers.set('x-vd-shell', 'neutral')
    if (pathname.startsWith('/matis')) headers.set('x-vd-client', 'auth')
    if (pathname === '/proposta') headers.set('x-vd-client', 'proposal')
    return NextResponse.next({ request: { headers } })
  }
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
  response.headers.set('Cache-Control', 'private, no-store')
  response.headers.set('Referrer-Policy', 'no-referrer')
  if (isTripToken(token)) setTripCookie(response, token, request.nextUrl.protocol === 'https:')
  return response
}

/** Without a trip on this phone, /viaggio has nothing to show: send the visitor to the portal. */
function guardTripApp(request: NextRequest) {
  const token = request.cookies.get(TRIP_TOKEN_COOKIE)?.value
  if (isTripToken(token)) {
    const response = NextResponse.next()
    setTripCookie(response, token, request.nextUrl.protocol === 'https:')
    return response
  }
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

  const forward = () => {
    const headers = new Headers(request.headers)
    headers.set('x-vd-client', request.nextUrl.pathname === '/login' ? 'auth' : 'staff')
    headers.set(
      'x-vd-shell',
      request.nextUrl.pathname.startsWith('/dashboard')
        ? 'staff'
        : identityId(request.nextUrl.searchParams.get('agenzia')) || 'neutral',
    )
    return NextResponse.next({ request: { headers } })
  }
  let response = forward()
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (toSet) => {
        for (const { name, value } of toSet) request.cookies.set(name, value)
        response = forward()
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
    const id = identityId(request.nextUrl.pathname.split('/dashboard/avvio/')[1])
    if (id) login.searchParams.set('agenzia', id)
    return NextResponse.redirect(login)
  }

  return response
}

const isStaffPath = (pathname: string) =>
  pathname.startsWith('/dashboard') || pathname.startsWith('/settings')

export const config = {
  matcher: [
    '/',
    '/recupero/:path*',
    '/manifest.webmanifest',
    '/icon-192',
    '/icon-512',
    '/apple-icon',
    '/offline',
    '/proposta',
    '/viaggio',
    '/dashboard/:path*',
    '/settings/:path*',
    '/login',
    '/matis/:path*',
    '/auth/:path*',
  ],
}
