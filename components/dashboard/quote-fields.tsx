'use client'
import { useState } from 'react'
import { euros, quote } from '@/lib/catalog'
import { itDate } from '@/lib/desk'

type Option = { id: string; title: string; destination: string; departure: string; price: number }
export function QuoteFields({
  offers,
  initial,
  editing = false,
}: {
  offers: Option[]
  initial: { offer_id?: string | null; people: number; subject?: string; amount?: number | null }
  editing?: boolean
}) {
  const [id, setId] = useState(initial.offer_id || '')
  const [people, setPeople] = useState(String(initial.people))
  const [manual, setManual] = useState<string | null>(editing ? String(initial.amount ?? '') : null)
  const [subject, setSubject] = useState<string | null>(initial.subject ?? null)
  const offer = offers.find((o) => o.id === id)
  const calculated = offer ? quote(offer.price, Number(people)) : ''
  const suggested = offer ? offer.destination + ' · ' + itDate(offer.departure) : ''
  return (
    <div className="quote-fields grid gap-3">
      <label>
        Offerta
        <select name="offer_id" value={id} onChange={(e) => setId(e.target.value)}>
          <option value="">Preventivo libero</option>
          {offers.map((o) => (
            <option key={o.id} value={o.id}>
              {o.title} · {itDate(o.departure)}
            </option>
          ))}
        </select>
      </label>
      <label>
        Destinazione e periodo
        <input
          required
          maxLength={120}
          name="subject"
          value={subject ?? suggested}
          onChange={(e) => setSubject(e.target.value)}
        />
      </label>
      {suggested && subject !== null && subject !== suggested && (
        <button type="button" className="justify-self-start underline" onClick={() => setSubject(null)}>
          Usa {suggested}
        </button>
      )}
      <div className="grid grid-cols-2 gap-3">
        <label>
          Partecipanti
          <input
            type="number"
            min="1"
            required
            name="people"
            value={people}
            onChange={(e) => setPeople(e.target.value)}
          />
        </label>
        <label>
          Totale (€)
          <input
            type="number"
            min="0"
            max="99999999.99"
            step="0.01"
            name="amount"
            value={manual ?? calculated}
            onChange={(e) => setManual(e.target.value)}
          />
        </label>
      </div>
      {offer && calculated && (
        <div className="quote-summary" aria-live="polite">
          {euros(offer.price)} × {people} = <strong>{euros(Number(calculated))}</strong>
          {manual !== null && (
            <button type="button" className="ml-2 underline" onClick={() => setManual(null)}>
              Usa totale calcolato
            </button>
          )}
        </div>
      )}
    </div>
  )
}
