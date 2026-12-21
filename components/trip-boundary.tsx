'use client'

import { useEffect, useState } from 'react'
import { isTripToken, readScope, scope, storageKey } from '@/lib/trip-token'
import { TravelApp } from './travel-app'

// Only adopt legacy edits if the old metadata proves ownership. Keep unassigned backups untouched.
async function migrateDevice() {
  const key = 'viaggio:meta:v1'
  const legacy = JSON.parse(localStorage.getItem(key) ?? 'null')
  if (!isTripToken(legacy?.token)) return
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(legacy.token))
  const owner = Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('')
  if (owner !== scope || scope !== readScope()) return
  const keys = ['amburgo:items:v2', 'amburgo:trip:v2', 'amburgo:checklist:v1', 'amburgo:notified:v2']
  for (const k of keys) {
    const raw = localStorage.getItem(k)
    if (raw && !localStorage.getItem(storageKey(k))) localStorage.setItem(storageKey(k), raw)
  }
  if (localStorage.getItem('amburgo:sync-pending') === '1') localStorage.setItem(storageKey('pending'), crypto.randomUUID())
  delete legacy.token
  localStorage.setItem(storageKey(key), JSON.stringify(legacy))
  for (const k of [...keys, 'amburgo:sync-pending', key]) localStorage.removeItem(k)
}

export function TripBoundary() {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    if (!readScope()) {
      if (navigator.onLine) window.location.replace('/')
      return
    }
    if (readScope() !== scope) return window.location.reload()
    let active = true
    migrateDevice().catch(() => undefined).then(() => {
      if (active && scope === readScope()) setReady(true)
    })
    return () => { active = false }
  }, [])
  return ready ? <TravelApp /> : <p className="p-6">Apertura viaggio…</p>
}
