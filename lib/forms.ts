import type { LucideIcon } from 'lucide-react'
import { POI_CATEGORIES, POI_PRIORITIES, RESERVATION_CATEGORIES, toOptions } from '@/lib/categories'
import type { ItemKind, TripSettings } from '@/lib/trip-data'

export type FieldDef =
  | {
      name: string
      label: string
      type: 'text' | 'date' | 'time' | 'textarea'
      placeholder?: string
      required?: boolean
      half?: boolean
      mono?: boolean
    }
  | {
      name: string
      label: string
      type: 'choice'
      options: { value: string; label: string; icon: LucideIcon }[]
    }

export type FormSection = { title?: string; fields: FieldDef[] }

export const FORM_SECTIONS: Record<ItemKind, FormSection[]> = {
  trasporto: [
    {
      fields: [
        { name: 'carrier', label: 'Compagnia / Mezzo', type: 'text', placeholder: 'Es. Lufthansa, Deutsche Bahn', half: true },
        { name: 'number', label: 'Numero volo / treno', type: 'text', placeholder: 'Es. LH 1234', half: true, mono: true },
        { name: 'from', label: 'Aeroporto / Stazione di partenza', type: 'text', placeholder: 'Es. Milano Malpensa (MXP)', required: true },
        { name: 'to', label: 'Aeroporto / Stazione di arrivo', type: 'text', placeholder: 'Es. Parigi Charles de Gaulle (CDG)', required: true },
      ],
    },
    {
      title: 'Quando',
      fields: [
        { name: 'date', label: 'Data', type: 'date', required: true },
        { name: 'departTime', label: 'Ora partenza', type: 'time', required: true, half: true },
        { name: 'arriveTime', label: 'Ora arrivo', type: 'time', half: true },
      ],
    },
    {
      title: 'Dettagli',
      fields: [
        { name: 'code', label: 'Codice PNR', type: 'text', placeholder: 'Es. X7K2QP', half: true, mono: true },
        { name: 'terminal', label: 'Terminal / Gate', type: 'text', placeholder: 'Es. T1 · B12', half: true },
        { name: 'notes', label: 'Note', type: 'textarea', placeholder: 'Bagaglio, posto, coincidenze…' },
      ],
    },
  ],
  hotel: [
    {
      fields: [
        { name: 'name', label: 'Nome struttura', type: 'text', placeholder: 'Es. Hotel Le Bristol', required: true },
        { name: 'address', label: 'Indirizzo completo', type: 'text', placeholder: 'Via, numero, CAP, città' },
      ],
    },
    {
      title: 'Soggiorno',
      fields: [
        { name: 'checkInDate', label: 'Check-in', type: 'date', required: true, half: true },
        { name: 'checkInTime', label: 'Ora check-in', type: 'time', half: true },
        { name: 'checkOutDate', label: 'Check-out', type: 'date', required: true, half: true },
        { name: 'checkOutTime', label: 'Ora check-out', type: 'time', half: true },
      ],
    },
    {
      title: 'Dettagli',
      fields: [
        { name: 'code', label: 'Codice prenotazione', type: 'text', placeholder: 'Es. 4823-1190', half: true, mono: true },
        { name: 'room', label: 'Camera / Contatto', type: 'text', placeholder: 'Es. 412 · +49 40…', half: true },
        { name: 'notes', label: 'Note', type: 'textarea', placeholder: 'Colazione inclusa, deposito bagagli…' },
      ],
    },
  ],
  parcheggio: [
    {
      fields: [
        { name: 'name', label: 'Nome parcheggio', type: 'text', placeholder: 'Es. Parcheggio P1 Malpensa', required: true },
        { name: 'address', label: 'Indirizzo', type: 'text', placeholder: 'Indirizzo o terminal' },
      ],
    },
    {
      title: 'Sosta',
      fields: [
        { name: 'inDate', label: 'Data ingresso', type: 'date', required: true, half: true },
        { name: 'inTime', label: 'Ora ingresso', type: 'time', required: true, half: true },
        { name: 'outDate', label: 'Data uscita', type: 'date', half: true },
        { name: 'outTime', label: 'Ora uscita', type: 'time', half: true },
      ],
    },
    {
      title: 'Dettagli',
      fields: [
        { name: 'spot', label: 'Posto / Piano', type: 'text', placeholder: 'Es. Piano -2, B14', half: true },
        { name: 'code', label: 'Codice / Targa', type: 'text', placeholder: 'Es. AB123CD', half: true, mono: true },
        { name: 'notes', label: 'Tariffa / Note', type: 'textarea', placeholder: 'Es. 59 € prepagati, navetta ogni 15 min' },
      ],
    },
  ],
  prenotazione: [
    {
      fields: [
        { name: 'title', label: 'Titolo', type: 'text', placeholder: 'Es. Cena al Fischereihafen', required: true },
        { name: 'category', label: 'Categoria', type: 'choice', options: toOptions(RESERVATION_CATEGORIES) },
        { name: 'location', label: 'Luogo / Indirizzo', type: 'text', placeholder: 'Es. Via, numero, città' },
      ],
    },
    {
      title: 'Quando',
      fields: [
        { name: 'date', label: 'Data', type: 'date', required: true, half: true },
        { name: 'time', label: 'Ora', type: 'time', half: true },
      ],
    },
    {
      title: 'Dettagli',
      fields: [
        { name: 'code', label: 'Codice prenotazione / Biglietto', type: 'text', placeholder: 'Es. ELB-55190', mono: true },
        { name: 'notes', label: 'Note', type: 'textarea', placeholder: 'Posti, dress code, chi ha i biglietti…' },
      ],
    },
  ],
  poi: [
    {
      fields: [
        { name: 'name', label: 'Nome luogo', type: 'text', placeholder: 'Es. Café Paris', required: true },
        { name: 'area', label: 'Quartiere / Indirizzo', type: 'text', placeholder: 'Es. Rathausstraße 4, Altstadt' },
        { name: 'category', label: 'Categoria', type: 'choice', options: toOptions(POI_CATEGORIES) },
        { name: 'priority', label: 'Priorità', type: 'choice', options: toOptions(POI_PRIORITIES) },
        { name: 'notes', label: 'Note personali', type: 'textarea', placeholder: 'Chi te l’ha consigliato, cosa ordinare…' },
      ],
    },
  ],
}

export function defaultValues(kind: ItemKind, trip: TripSettings): Record<string, string> {
  const start = trip.start
  const end = trip.end || trip.start
  switch (kind) {
    case 'trasporto':
      return { date: start }
    case 'hotel':
      return { checkInDate: start, checkInTime: '15:00', checkOutDate: end, checkOutTime: '11:00' }
    case 'parcheggio':
      return { inDate: start, outDate: end }
    case 'prenotazione':
      return { date: start, category: 'ristorante' }
    case 'poi':
      return { category: 'cibo', priority: 'media' }
  }
}
