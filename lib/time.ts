'use client'

import { useSyncExternalStore } from 'react'

let now = Date.now()
const listeners = new Set<() => void>()
let timer: ReturnType<typeof setInterval> | undefined

function tick() {
  now = Date.now()
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  if (!timer) {
    now = Date.now()
    timer = setInterval(tick, 30_000)
    document.addEventListener('visibilitychange', tick)
  }
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0 && timer) {
      clearInterval(timer)
      timer = undefined
      document.removeEventListener('visibilitychange', tick)
    }
  }
}

/** Current time refreshed every 30s; null during server render. */
export function useNow(): number | null {
  return useSyncExternalStore(
    subscribe,
    () => now,
    () => null,
  )
}

export const MINUTE = 60_000
export const HOUR = 60 * MINUTE
export const DAY = 24 * HOUR

export function toTimestamp(date: string, time?: string) {
  return new Date(`${date}T${time || '00:00'}`).getTime()
}

export function mapsUrl(query: string) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`
}

const dayFormatter = new Intl.DateTimeFormat('it-IT', { weekday: 'long', day: 'numeric', month: 'long' })
const shortFormatter = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'short' })
const compactFormatter = new Intl.DateTimeFormat('it-IT', { weekday: 'short', day: 'numeric', month: 'short' })

export function formatDay(date: string) {
  return dayFormatter.format(new Date(`${date}T12:00`))
}

export function formatShortDay(date: string) {
  return shortFormatter.format(new Date(`${date}T12:00`))
}

export function formatCompactDay(date: string) {
  return compactFormatter.format(new Date(`${date}T12:00`))
}

const monthFormatter = new Intl.DateTimeFormat('it-IT', { month: 'long' })

/** "12 – 16 Maggio 2026", "28 Aprile – 3 Maggio 2026" or with both years when they differ. */
export function formatTripRange(start: string, end: string) {
  const a = new Date(`${start}T12:00`)
  const b = new Date(`${end}T12:00`)
  const month = (d: Date) => {
    const name = monthFormatter.format(d)
    return name.charAt(0).toUpperCase() + name.slice(1)
  }
  if (a.getFullYear() !== b.getFullYear()) {
    return `${a.getDate()} ${month(a)} ${a.getFullYear()} – ${b.getDate()} ${month(b)} ${b.getFullYear()}`
  }
  if (a.getMonth() !== b.getMonth()) {
    return `${a.getDate()} ${month(a)} – ${b.getDate()} ${month(b)} ${b.getFullYear()}`
  }
  if (a.getDate() === b.getDate()) return `${a.getDate()} ${month(a)} ${a.getFullYear()}`
  return `${a.getDate()} – ${b.getDate()} ${month(b)} ${b.getFullYear()}`
}

export function formatRelative(ms: number) {
  if (ms <= 0) return 'adesso'
  const minutes = Math.round(ms / MINUTE)
  if (minutes < 60) return `tra ${minutes} min`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) {
    const rest = minutes % 60
    return rest ? `tra ${hours} h ${rest} min` : `tra ${hours} h`
  }
  const days = Math.floor(hours / 24)
  return days === 1 ? 'domani' : `tra ${days} giorni`
}
