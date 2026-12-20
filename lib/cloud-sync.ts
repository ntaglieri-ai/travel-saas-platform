'use client'

import { useSyncExternalStore } from 'react'
import {
  checklistStore,
  itemsStore,
  normalizeChecklist,
  normalizeItems,
  normalizeTrip,
  tripStore,
} from '@/lib/storage'
import { normalizeTripMeta, tripMetaStore } from '@/lib/trip-meta'
import { readScope, scope, storageKey, SCOPE_COOKIE } from '@/lib/trip-token'
import type { TripItem, TripSettings } from '@/lib/trip-data'

/**
 * The trip lives in `public.trips.data` (jsonb). The row itself (agency, client, destination)
 * is created by the agency; the app only reads and writes its `data`. The table is closed to
 * the public key: travellers go through two database functions that require the trip's code
 * from their private link (see `lib/trip-token.ts`).
 */
const PENDING_KEY = storageKey('pending')
const PUSH_DELAY_MS = 400
const POLL_MS = 30_000

export type CloudTripState = {
  version: 2
  updatedAt: string
  trip: TripSettings
  items: TripItem[]
  checklist: Record<string, boolean>
}

async function sync(action: 'read' | 'save', data?: CloudTripState) {
  if (!scope || readScope() !== scope) {
    window.location.reload()
    return null
  }
  const response = await fetch('/api/trip', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Trip-Scope': scope },
    body: JSON.stringify({ action, data }),
  }).catch(() => null)
  if (scope !== readScope() || response?.status === 409) {
    window.location.reload()
    return null
  }
  if (response?.status === 401) {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith(storageKey(''))) localStorage.removeItem(key)
    }
    document.cookie = SCOPE_COOKIE + '=; Path=/; Max-Age=0'
    window.location.replace('/')
  }
  return response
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

const hasPending = () => window.localStorage.getItem(PENDING_KEY) !== null

async function push() {
  const pending = localStorage.getItem(PENDING_KEY)
  if (!pending) return
  setStatus({ state: 'syncing' })
  const response = await sync('save', { ...localSnapshot(), updatedAt: new Date().toISOString() })
  if (!response?.ok) return setStatus({ state: 'offline' })
  if (pending !== localStorage.getItem(PENDING_KEY)) return
  window.localStorage.removeItem(PENDING_KEY)
  setStatus({ state: 'synced', lastSyncedAt: Date.now() })
}

function schedulePush() {
  if (applyingRemote) return
  window.localStorage.setItem(PENDING_KEY, crypto.randomUUID())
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
  if (hasPending()) return push()
  setStatus({ state: 'syncing' })
  const response = await sync('read')
  const bundle = response?.ok ? await response.json().catch(() => null) : null
  if (!isRecord(bundle)) return setStatus({ state: 'offline' })
  const meta = normalizeTripMeta(bundle)
  if (JSON.stringify(meta) !== JSON.stringify(tripMetaStore.get())) tripMetaStore.set(meta)

  // A local edit made while the request was in flight wins over what we just read.
  if (hasPending()) return

  const remote = normalizeCloudData(bundle.data)
  const local = localSnapshot()

  if (!sameContent(remote, local)) applyRemote(remote)
  setStatus({ state: 'synced', lastSyncedAt: Date.now() })
}

export function startCloudSync() {
  if (!scope) {
    setStatus({ state: 'disabled' })
    return () => undefined
  }
  const unsubscribers = [tripStore, itemsStore, checklistStore].map((store) => store.subscribe(schedulePush))

  const refresh = () => {
    if (scope !== readScope()) return window.location.reload()
    if (document.visibilityState === 'visible') void pull()
  }
  const onOffline = () => setStatus({ state: 'offline' })

  void pull()
  document.addEventListener('visibilitychange', refresh)
  window.addEventListener('pageshow', refresh)
  window.addEventListener('online', refresh)
  window.addEventListener('offline', onOffline)
  const poll = setInterval(refresh, POLL_MS)

  return () => {
    unsubscribers.forEach((unsubscribe) => unsubscribe())
    document.removeEventListener('visibilitychange', refresh)
    window.removeEventListener('pageshow', refresh)
    window.removeEventListener('online', refresh)
    window.removeEventListener('offline', onOffline)
    if (pushTimer) clearTimeout(pushTimer)
    clearInterval(poll)
  }
}
