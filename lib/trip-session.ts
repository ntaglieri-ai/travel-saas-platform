import 'server-only'
import { createHash } from 'node:crypto'
import { TRIP_TOKEN_COOKIE, TRIP_TOKEN_MAX_AGE, SCOPE_COOKIE } from './trip-token'

export const tripScope = (token: string) => createHash('sha256').update(token).digest('hex')

type CookieSetter = {
  cookies: {
    set: (name: string, value: string, options: { path: string; maxAge: number; sameSite: 'lax'; secure: boolean; httpOnly: boolean }) => unknown
  }
}

export function setTripCookie(target: CookieSetter, token: string, secure: boolean) {
  const options = { path: '/', maxAge: TRIP_TOKEN_MAX_AGE, sameSite: 'lax' as const, secure }
  target.cookies.set(TRIP_TOKEN_COOKIE, token, { ...options, httpOnly: true })
  target.cookies.set(SCOPE_COOKIE, tripScope(token), { ...options, httpOnly: false })
}
