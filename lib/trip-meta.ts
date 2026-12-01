'use client'

import { createPersistentStore, usePersistentStore } from '@/lib/storage'
import { resolveCover } from '@/lib/trip-covers'

/**
 * The trip card set by the agency (destination, tagline, cover), kept on the phone so the
 * app shows it offline too. `token` records which trip link it, and the local data, belong to.
 */
export type TripMeta = {
  token: string | null
  clientName: string
  destination: string
  tagline: string
  coverUrl: string | null
}

export const EMPTY_TRIP_META: TripMeta = {
  token: null,
  clientName: '',
  destination: '',
  tagline: '',
  coverUrl: null,
}

const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '')

export function normalizeTripMeta(raw: unknown): TripMeta {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return EMPTY_TRIP_META
  const data = raw as Record<string, unknown>
  return {
    token: text(data.token) || null,
    clientName: text(data.clientName),
    destination: text(data.destination),
    tagline: text(data.tagline),
    coverUrl: text(data.coverUrl) || null,
  }
}

export const tripMetaStore = createPersistentStore<TripMeta>('viaggio:meta:v1', EMPTY_TRIP_META, normalizeTripMeta)

export const useTripMeta = () => usePersistentStore(tripMetaStore)

/** Elegant fallbacks for a trip the agency has not described yet (or no trip link at all). */
export const TRIP_FALLBACK = {
  title: 'Il tuo viaggio',
  tagline: 'Ogni dettaglio del viaggio, in un unico posto',
} as const

/** The destination without notes in brackets: `Amburgo (Demo B2B)` → `Amburgo`. */
export const placeName = (meta: TripMeta) => meta.destination.replace(/\s*\(.*?\)\s*/g, ' ').trim()

export const tripTitle = (meta: TripMeta) => placeName(meta) || TRIP_FALLBACK.title
export const tripTagline = (meta: TripMeta) => meta.tagline || TRIP_FALLBACK.tagline

/** The curated Hamburg guide only makes sense for a trip to Hamburg. */
export const isHamburg = (destination: string) => /amburgo|hamburg/i.test(destination)

const HAMBURG_COVER = {
  url: '/images/speicherstadt.png',
  alt: 'I magazzini in mattoni della Speicherstadt riflessi nel canale all’ora blu',
}

/** The trip's cover; a Hamburg trip without one keeps the bundled Speicherstadt photo. */
export function tripCover(meta: TripMeta) {
  if (!meta.coverUrl && isHamburg(meta.destination)) return HAMBURG_COVER
  const cover = resolveCover(meta.coverUrl)
  return { url: cover.url, alt: cover.alt || `Copertina del viaggio a ${tripTitle(meta)}` }
}
