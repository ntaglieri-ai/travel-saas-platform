'use client'
import { useState } from 'react'
import { TripQrDialog } from './trip-qr-dialog'
import type { StaffTrip } from '@/lib/trips'
import { tripLinkPath } from '@/lib/trip-token'
export function EditorShare({ trip }: { trip: StaffTrip }) {
  const [url, setUrl] = useState('')
  if (process.env.NEXT_PUBLIC_LOCAL_DESK === '1')
    return (
      <p id="condividi">
        Viaggio locale.{' '}
        <a href={tripLinkPath(trip.token)} target="_blank" rel="noreferrer" className="underline">
          Apri su questo PC
        </a>
      </p>
    )
  return (
    <div id="condividi" className="rounded-xl border bg-white p-4">
      <p className="mb-3">
        Il link privato dà accesso al viaggio e ai documenti di <b>{trip.clientName}</b>. Condividilo solo con il
        destinatario.
      </p>
      <button className="btn-send" onClick={() => setUrl(location.origin + tripLinkPath(trip.token))}>
        Apri QR e link privato
      </button>
      <TripQrDialog
        trip={url ? trip : null}
        url={url}
        onOpenChange={(open) => {
          if (!open) setUrl('')
        }}
      />
    </div>
  )
}
