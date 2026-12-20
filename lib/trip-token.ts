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

export const SCOPE_COOKIE = 'vd_scope'
export function readScope() {
  if (typeof document === 'undefined') return null
  return document.cookie.split('; ').find(c => /^vd_scope=[a-f0-9]{64}$/.test(c))?.slice(SCOPE_COOKIE.length + 1) ?? null
}

// Pin the tab to the trip it opened, even if another tab changes the cookie.
export const scope = readScope()
export const storageKey = (key: string) => 'vd:' + scope + ':' + key
