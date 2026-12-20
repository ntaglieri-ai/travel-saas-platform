'use client'

import { storageKey, scope } from './trip-token'
import { useSyncExternalStore } from 'react'
import type { ItemKind, TripItem, TripSettings } from '@/lib/trip-data'

type Updater<T> = T | ((prev: T) => T)

export type PersistentStore<T> = {
  get: () => T
  set: (next: Updater<T>) => void
  subscribe: (listener: () => void) => () => void
  initial: T
}

export function createPersistentStore<T>(
  key: string,
  initial: T,
  normalize: (raw: unknown) => T = (raw) => (raw ?? initial) as T,
): PersistentStore<T> {
  key = storageKey(key)
  let cache: { value: T } | null = null
  const listeners = new Set<() => void>()

  const get = () => {
    if (cache) return cache.value
    let value = initial
    try {
      const raw = scope && window.localStorage.getItem(key)
      if (raw) value = normalize(JSON.parse(raw))
    } catch {
      value = initial
    }
    cache = { value }
    return value
  }

  const set = (next: Updater<T>) => {
    const value = typeof next === 'function' ? (next as (prev: T) => T)(get()) : next
    cache = { value }
    try {
      if (scope) window.localStorage.setItem(key, JSON.stringify(value))
    } catch {
      // Storage full or disabled: keep the in-memory value for this session.
    }
    listeners.forEach((listener) => listener())
  }

  const subscribe = (listener: () => void) => {
    listeners.add(listener)
    const onStorage = (event: StorageEvent) => {
      if (event.key === key || event.key === null) {
        cache = null
        listener()
      }
    }
    window.addEventListener('storage', onStorage)
    return () => {
      listeners.delete(listener)
      window.removeEventListener('storage', onStorage)
    }
  }

  return { get, set, subscribe, initial }
}

export function usePersistentStore<T>(store: PersistentStore<T>): T {
  return useSyncExternalStore(store.subscribe, store.get, () => store.initial)
}

const ITEM_KINDS: ItemKind[] = ['trasporto', 'hotel', 'parcheggio', 'prenotazione', 'poi']

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value)

export function normalizeItems(raw: unknown): TripItem[] {
  if (!Array.isArray(raw)) return []
  return raw.filter(
    (item): item is TripItem =>
      isRecord(item) && typeof item.id === 'string' && ITEM_KINDS.includes(item.kind as ItemKind),
  )
}

export function normalizeTrip(raw: unknown): TripSettings {
  if (!isRecord(raw)) return { start: '', end: '' }
  return {
    start: typeof raw.start === 'string' ? raw.start : '',
    end: typeof raw.end === 'string' ? raw.end : '',
  }
}

export function normalizeChecklist(raw: unknown): Record<string, boolean> {
  if (!isRecord(raw)) return {}
  return Object.fromEntries(Object.entries(raw).filter(([, value]) => typeof value === 'boolean')) as Record<
    string,
    boolean
  >
}

const normalizeStringList = (raw: unknown): string[] =>
  Array.isArray(raw) ? raw.filter((value): value is string => typeof value === 'string') : []

export const itemsStore = createPersistentStore<TripItem[]>('amburgo:items:v2', [], normalizeItems)
export const tripStore = createPersistentStore<TripSettings>('amburgo:trip:v2', { start: '', end: '' }, normalizeTrip)
export const checklistStore = createPersistentStore<Record<string, boolean>>(
  'amburgo:checklist:v1',
  {},
  normalizeChecklist,
)
export const notifiedStore = createPersistentStore<string[]>('amburgo:notified:v2', [], normalizeStringList)

export type BackupFile = {
  app: 'amburgo'
  version: 2
  exportedAt: string
  trip: TripSettings
  items: TripItem[]
  checklist: Record<string, boolean>
}

export function createBackup(): BackupFile {
  return {
    app: 'amburgo',
    version: 2,
    exportedAt: new Date().toISOString(),
    trip: tripStore.get(),
    items: itemsStore.get(),
    checklist: checklistStore.get(),
  }
}

/** Validates an imported backup and returns it, or throws with an Italian message. */
export function parseBackup(raw: string): BackupFile {
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    throw new Error('Il file non è un JSON valido.')
  }
  if (!isRecord(data)) throw new Error('Il file è vuoto o danneggiato.')
  if (data.app !== 'amburgo' || !Array.isArray(data.items)) {
    throw new Error('Questo file non è un backup del diario di viaggio.')
  }
  return {
    app: 'amburgo',
    version: 2,
    exportedAt: String(data.exportedAt ?? ''),
    trip: normalizeTrip(data.trip),
    items: normalizeItems(data.items),
    checklist: normalizeChecklist(data.checklist),
  }
}

export function restoreBackup(backup: BackupFile) {
  tripStore.set(backup.trip)
  itemsStore.set(backup.items)
  checklistStore.set(backup.checklist)
  notifiedStore.set([])
}

export function clearAllData() {
  tripStore.set({ start: '', end: '' })
  itemsStore.set([])
  checklistStore.set({})
  notifiedStore.set([])
}
