import type { ScheduledItem, TripItem, TripSettings } from '@/lib/trip-data'
import { DAY, HOUR, MINUTE, toTimestamp } from '@/lib/time'

export type TimelineFilter = 'tutti' | 'voli' | 'hotel' | 'parcheggi' | 'prenotazioni'
export type EntryPhase = 'partenza' | 'checkin' | 'checkout' | 'ingresso' | 'evento'

export type TimelineEntry = {
  key: string
  item: ScheduledItem
  phase: EntryPhase
  date: string
  time: string
  at: number
  filter: Exclude<TimelineFilter, 'tutti'>
}

export function buildTimeline(items: TripItem[]): TimelineEntry[] {
  const entries: TimelineEntry[] = []
  const push = (item: ScheduledItem, phase: EntryPhase, date: string, time: string, filter: TimelineEntry['filter']) => {
    if (!date) return
    entries.push({ key: `${item.id}:${phase}`, item, phase, date, time, at: toTimestamp(date, time), filter })
  }

  for (const item of items) {
    switch (item.kind) {
      case 'trasporto':
        push(item, 'partenza', item.date, item.departTime, 'voli')
        break
      case 'hotel':
        push(item, 'checkin', item.checkInDate, item.checkInTime, 'hotel')
        push(item, 'checkout', item.checkOutDate, item.checkOutTime, 'hotel')
        break
      case 'parcheggio':
        push(item, 'ingresso', item.inDate, item.inTime, 'parcheggi')
        break
      case 'prenotazione':
        push(item, 'evento', item.date, item.time, 'prenotazioni')
        break
    }
  }

  return entries.sort((a, b) => a.at - b.at)
}

export function entryTitle(entry: TimelineEntry) {
  const { item } = entry
  switch (item.kind) {
    case 'trasporto':
      return [item.carrier, item.number].filter(Boolean).join(' ') || `${item.from} → ${item.to}`
    case 'hotel':
      return item.name
    case 'parcheggio':
      return item.name
    case 'prenotazione':
      return item.title
  }
}

export function entryLocation(entry: TimelineEntry) {
  const { item } = entry
  switch (item.kind) {
    case 'trasporto':
      return item.from
    case 'hotel':
    case 'parcheggio':
      return item.address
    case 'prenotazione':
      return item.location
  }
}

const PHASE_REMINDER: Record<EntryPhase, string> = {
  partenza: 'Partenza',
  checkin: 'Check-in',
  checkout: 'Check-out',
  ingresso: 'Ingresso parcheggio',
  evento: 'Prenotazione',
}

export function entryReminderTitle(entry: TimelineEntry) {
  return `${PHASE_REMINDER[entry.phase]}: ${entryTitle(entry)}`
}

/** Flights and trains get an earlier heads-up than everything else. */
export function reminderWindow(entry: TimelineEntry) {
  return entry.phase === 'partenza' ? 3 * HOUR : 2 * HOUR
}

export function dueReminders(entries: TimelineEntry[], current: number) {
  return entries.filter((entry) => {
    if (!entry.time) return false
    const diff = entry.at - current
    return diff > 0 && diff <= reminderWindow(entry)
  })
}

export type TripStatus =
  | { phase: 'before'; days: number; hours: number; minutes: number; label: string }
  | { phase: 'during'; day: number; totalDays: number; label: string }
  | { phase: 'after'; label: string }
  | { phase: 'empty'; label: string }

export function getTripRange(trip: TripSettings, entries: TimelineEntry[]) {
  const startDate = trip.start || entries[0]?.date
  const endDate = trip.end || entries[entries.length - 1]?.date || startDate
  if (!startDate || !endDate) return null
  return { startDate, endDate }
}

export function getTripStatus(trip: TripSettings, entries: TimelineEntry[], current: number): TripStatus {
  const range = getTripRange(trip, entries)
  if (!range) return { phase: 'empty', label: 'Imposta le date' }

  const startDay = toTimestamp(range.startDate)
  const endOfTrip = toTimestamp(range.endDate) + DAY - 1
  const firstOnStartDay = entries.find((entry) => entry.date === range.startDate && entry.time)
  const departure = firstOnStartDay ? firstOnStartDay.at : startDay

  if (current < departure) {
    const diff = departure - current
    const days = Math.floor(diff / DAY)
    const hours = Math.floor((diff % DAY) / HOUR)
    const minutes = Math.floor((diff % HOUR) / MINUTE)
    const label = days > 0 ? `Partenza tra ${days} g ${hours} h` : `Partenza tra ${hours} h ${minutes} min`
    return { phase: 'before', days, hours, minutes, label }
  }

  if (current <= endOfTrip) {
    const totalDays = Math.round((toTimestamp(range.endDate) - startDay) / DAY) + 1
    const day = Math.min(totalDays, Math.floor((current - startDay) / DAY) + 1)
    return { phase: 'during', day, totalDays, label: `Giorno ${day} di ${totalDays}` }
  }

  return { phase: 'after', label: 'Viaggio concluso' }
}
