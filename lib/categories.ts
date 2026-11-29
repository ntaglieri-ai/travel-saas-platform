import {
  ArrowUp,
  BedDouble,
  Coffee,
  Landmark,
  MapPin,
  Minus,
  Music,
  Palette,
  Plane,
  Sparkles,
  SquareParking,
  Ticket,
  UtensilsCrossed,
  Wine,
  type LucideIcon,
} from 'lucide-react'
import type { ItemKind, PoiCategory, PoiPriority, ReservationCategory } from '@/lib/trip-data'

type Meta = { label: string; icon: LucideIcon }

export const ITEM_KINDS: Record<ItemKind, Meta & { short: string }> = {
  trasporto: { label: 'Volo / Trasporto', short: 'Volo', icon: Plane },
  hotel: { label: 'Hotel / Alloggio', short: 'Hotel', icon: BedDouble },
  parcheggio: { label: 'Parcheggio', short: 'Parcheggio', icon: SquareParking },
  prenotazione: { label: 'Altre prenotazioni', short: 'Prenotazione', icon: Ticket },
  poi: { label: 'Punto di interesse', short: 'Luogo', icon: MapPin },
}

export const RESERVATION_CATEGORIES: Record<ReservationCategory, Meta> = {
  ristorante: { label: 'Ristorante', icon: UtensilsCrossed },
  museo: { label: 'Museo', icon: Landmark },
  evento: { label: 'Evento', icon: Music },
  altro: { label: 'Altro', icon: Sparkles },
}

export const POI_CATEGORIES: Record<PoiCategory, Meta> = {
  architettura: { label: 'Architettura', icon: Landmark },
  cibo: { label: 'Cibo & Caffè', icon: Coffee },
  cultura: { label: 'Cultura', icon: Palette },
  notte: { label: 'Vita Notturna', icon: Wine },
  altro: { label: 'Altro', icon: MapPin },
}

export const POI_PRIORITIES: Record<PoiPriority, Meta> = {
  alta: { label: 'Alta', icon: ArrowUp },
  media: { label: 'Media', icon: Minus },
}

export function toOptions<T extends string>(record: Record<T, Meta>) {
  return (Object.keys(record) as T[]).map((value) => ({ value, ...record[value] }))
}
