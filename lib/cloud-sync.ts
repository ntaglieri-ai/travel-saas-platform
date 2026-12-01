'use client'

import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { useSyncExternalStore } from 'react'
import {
  checklistStore,
  itemsStore,
  normalizeChecklist,
  normalizeItems,
  normalizeTrip,
  tripStore,
} from '@/lib/storage'
import { EMPTY_TRIP_META, normalizeTripMeta, tripMetaStore } from '@/lib/trip-meta'
import { readTripToken } from '@/lib/trip-token'
import type { TripItem, TripSettings } from '@/lib/trip-data'

/**
 * The trip lives in `public.trips.data` (jsonb). The row itself (agency, client, destination)
 * is created by the agency; the app only reads and writes its `data`. The table is closed to
 * the public key: travellers go through two database functions that require the trip's code
 * from their private link (see `lib/trip-token.ts`).
 */
const PENDING_KEY = 'amburgo:sync-pending'
const PUSH_DELAY_MS = 400
const POLL_MS = 30_000

export type CloudTripState = {
  version: 2
  updatedAt: string
  trip: TripSettings
  items: TripItem[]
  checklist: Record<string, boolean>
}

let client: SupabaseClient | null = null

function getClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key || key.startsWith('INSERISCI')) return null
  client ??= createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
  return client
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value)

/**
 * The row starts as `{}`, and older clients may have written other shapes, so every
 * field falls back to an empty value before it reaches React state.
 */
export function normalizeCloudData(raw: unknown): CloudTripState {
  const data = isRecord(raw) ? raw : {}
  const merged = [
    ...normalizeItems(data?.items),
    ...normalizeItems(data?.bookings),
    ...normalizeItems(data?.pois),
  ]
  const seen = new Set<string>()
  const items = merged.filter((item) => (seen.has(item.id) ? false : (seen.add(item.id), true)))
  return {
    version: 2,
    updatedAt: typeof data?.updatedAt === 'string' ? data.updatedAt : '',
    trip: normalizeTrip(data?.trip),
    items,
    checklist: normalizeChecklist(data?.checklist),
  }
}

function localSnapshot(): Omit<CloudTripState, 'updatedAt'> {
  return {
    version: 2,
    trip: tripStore.get(),
    items: itemsStore.get() || [],
    checklist: checklistStore.get() || {},
  }
}

const sameContent = (a: Omit<CloudTripState, 'updatedAt'>, b: Omit<CloudTripState, 'updatedAt'>) =>
  JSON.stringify([a.trip, a.items, a.checklist]) === JSON.stringify([b.trip, b.items, b.checklist])

/* ---------- status, for the settings panel ---------- */

export type SyncStatus = {
  state: 'disabled' | 'syncing' | 'synced' | 'offline'
  lastSyncedAt: number | null
}

let status: SyncStatus = { state: 'syncing', lastSyncedAt: null }
const statusListeners = new Set<() => void>()
const SERVER_STATUS: SyncStatus = { state: 'syncing', lastSyncedAt: null }

function setStatus(next: Partial<SyncStatus>) {
  status = { ...status, ...next }
  statusListeners.forEach((listener) => listener())
}

export function useSyncStatus() {
  return useSyncExternalStore(
    (listener) => {
      statusListeners.add(listener)
      return () => statusListeners.delete(listener)
    },
    () => status,
    () => SERVER_STATUS,
  )
}

/* ---------- push / pull ---------- */

let applyingRemote = false
let pushTimer: ReturnType<typeof setTimeout> | null = null

const hasPending = () => window.localStorage.getItem(PENDING_KEY) === '1'

async function push() {
  const supabase = getClient()
  const token = readTripToken()
  if (!supabase || !token) return
  window.localStorage.setItem(PENDING_KEY, '1')
  setStatus({ state: 'syncing' })
  const updatedAt = new Date().toISOString()
  const { data: saved, error } = await supabase.rpc('save_trip_by_token', {
    p_token: token,
    p_data: { ...localSnapshot(), updatedAt },
  })
  if (error || saved !== true) {
    console.error('[sync] Supabase update failed:', error?.message ?? 'trip not found for this link')
    setStatus({ state: 'offline' })
    return
  }
  window.localStorage.removeItem(PENDING_KEY)
  setStatus({ state: 'synced', lastSyncedAt: Date.now() })
}

function schedulePush() {
  if (applyingRemote) return
  window.localStorage.setItem(PENDING_KEY, '1')
  if (pushTimer) clearTimeout(pushTimer)
  pushTimer = setTimeout(() => {
    pushTimer = null
    void push()
  }, PUSH_DELAY_MS)
}

function applyRemote(remote: CloudTripState) {
  applyingRemote = true
  try {
    tripStore.set(remote.trip)
    itemsStore.set(remote.items || [])
    checklistStore.set(remote.checklist || {})
  } finally {
    applyingRemote = false
  }
}

export async function pull() {
  const supabase = getClient()
  const token = readTripToken()
  if (!supabase || !token) return
  if (hasPending()) return push()

  setStatus({ state: 'syncing' })
  const { data: bundle, error } = await supabase.rpc('get_trip_bundle_by_token', { p_token: token })
  if (error || !isRecord(bundle)) {
    console.error('[sync] Supabase read failed:', error?.message ?? 'trip not found for this link')
    setStatus({ state: 'offline' })
    return
  }

  // The trip card (destination, tagline, cover) is set by the agency: always take the server's.
  const meta = normalizeTripMeta({ ...bundle, token })
  if (JSON.stringify(meta) !== JSON.stringify(tripMetaStore.get())) tripMetaStore.set(meta)

  // A local edit made while the request was in flight wins over what we just read.
  if (hasPending()) return

  const remote = normalizeCloudData(bundle.data)
  const local = localSnapshot()

  // No updatedAt means the app has never saved this trip: seed it with this device's data.
  if (!remote.updatedAt) {
    const localHasData = local.items.length > 0 || Boolean(local.trip.start) || Object.keys(local.checklist).length > 0
    if (localHasData) return push()
  } else if (!sameContent(remote, local)) {
    applyRemote(remote)
  }
  setStatus({ state: 'synced', lastSyncedAt: Date.now() })
}

/**
 * A phone that opens a different trip link must not carry the previous trip's data into it
 * (an empty trip would be seeded with them). Data saved before trip links existed has no
 * owner yet and is kept: it belongs to the first trip this phone opens.
 */
function forgetOtherTrip(token: string) {
  const owner = tripMetaStore.get().token
  if (!owner || owner === token) return
  window.localStorage.removeItem(PENDING_KEY)
  applyRemote({ version: 2, updatedAt: '', trip: { start: '', end: '' }, items: [], checklist: {} })
  tripMetaStore.set({ ...EMPTY_TRIP_META, token })
}

/**
 * Starts two-way sync with Supabase. Returns a cleanup function. Without a trip link the app
 * stays local to this phone.
 */
export function startCloudSync() {
  const token = readTripToken()
  if (!getClient() || !token) {
    setStatus({ state: 'disabled' })
    return () => undefined
  }
  forgetOtherTrip(token)

  const unsubscribers = [tripStore, itemsStore, checklistStore].map((store) => store.subscribe(schedulePush))

  const refresh = () => {
    if (document.visibilityState === 'visible') void pull()
  }
  const onOffline = () => setStatus({ state: 'offline' })

  void pull()
  document.addEventListener('visibilitychange', refresh)
  window.addEventListener('online', refresh)
  window.addEventListener('offline', onOffline)
  const poll = setInterval(refresh, POLL_MS)

  return () => {
    unsubscribers.forEach((unsubscribe) => unsubscribe())
    document.removeEventListener('visibilitychange', refresh)
    window.removeEventListener('online', refresh)
    window.removeEventListener('offline', onOffline)
    clearInterval(poll)
  }
}
