'use client'
import { useTripMeta } from '@/lib/trip-meta'
import { useState } from 'react'
import { scope } from '@/lib/trip-token'
export function AgencyProgram() {
  const { program } = useTripMeta()
  const [error, setError] = useState('')
  if (!program || (!program.stops.length && !program.documents.length)) return null
  async function download(id: string) {
    setError('')
    try {
      const res = await fetch('/api/trip', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Trip-Scope': scope ?? '' },
        body: JSON.stringify({ action: 'pdf', id }),
      })
      if (!res.ok) throw Error()
      const url = URL.createObjectURL(await res.blob()),
        link = document.createElement('a')
      link.href = url
      link.download = 'viaggio-' + id + '.pdf'
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 60000)
    } catch {
      setError('Download non disponibile. Controlla la connessione o riapri il viaggio.')
    }
  }
  return (
    <section className="mb-6 rounded-3xl border bg-card p-5">
      <h2 className="font-serif text-3xl">Programma dell’agenzia</h2>
      {program.stops.map((s, i) => (
        <div key={i} className="mt-4 wrap-anywhere border-t pt-4">
          {s.day !== program.stops[i - 1]?.day && (
            <h3 className="mb-2 text-sm font-bold capitalize">
              {new Date(s.day + 'T12:00:00').toLocaleDateString('it-IT', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
              })}
            </h3>
          )}
          <p className="text-xs tracking-wider text-accent">
            {s.time} · {s.kind}
          </p>
          <strong>{s.title}</strong>
          <p className="whitespace-pre-line text-sm">{s.details}</p>
        </div>
      ))}
      {!!program.documents.length && (
        <>
          <h3 className="mt-6 font-semibold">Documenti e voucher</h3>
          <p className="text-xs">Per scaricare i PDF serve una connessione.</p>
        </>
      )}
      {program.documents.map((d) => (
        <button
          key={d.id}
          onClick={() => download(d.id)}
          className="block w-full wrap-anywhere border-b py-3 text-left text-sm underline"
        >
          ↓ {d.filename}
        </button>
      ))}
      {error && <p role="alert">{error}</p>}
    </section>
  )
}
