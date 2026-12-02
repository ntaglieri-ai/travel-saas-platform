/**
 * A traveller reaches their trip through a private link (`/?viaggio=<code>`). The code is
 * `public.trips.access_token`: the only way to read or write that trip with the public key.
 * The proxy moves it from the link into a cookie, so it survives reloads and app installs.
 */
export const TRIP_LINK_PARAM = 'viaggio'
export const TRIP_TOKEN_COOKIE = 'trip_token'
export const TRIP_TOKEN_MAX_AGE = 60 * 60 * 24 * 400
/** Where the traveller's app lives. */
export const TRIP_APP_PATH = '/viaggio'

const TOKEN_RE = /^[0-9a-f]{32}$/

export const isTripToken = (value: unknown): value is string => typeof value === 'string' && TOKEN_RE.test(value)

/** Path of the traveller's link; the caller adds the origin. */
export const tripLinkPath = (token: string) => `/?${TRIP_LINK_PARAM}=${token}`

type CookieSetter = {
  cookies: {
    set: (name: string, value: string, options: { path: string; maxAge: number; sameSite: 'lax'; secure: boolean }) => unknown
  }
}

/** Saves the trip code on the phone (proxy for links, server action for the portal form). */
export function setTripCookie(target: CookieSetter, token: string, secure: boolean) {
  target.cookies.set(TRIP_TOKEN_COOKIE, token, { path: '/', maxAge: TRIP_TOKEN_MAX_AGE, sameSite: 'lax', secure })
}

/** Client side: the trip code saved by the proxy, if any. */
export function readTripToken(): string | null {
  if (typeof document === 'undefined') return null
  const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${TRIP_TOKEN_COOKIE}=([^;]*)`))
  const value = match ? decodeURIComponent(match[1]) : null
  return isTripToken(value) ? value : null
}
