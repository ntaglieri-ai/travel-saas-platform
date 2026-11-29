'use client'

import { BellOff, BellRing, Send } from 'lucide-react'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { notificationsSupported, sendNotification } from '@/lib/notify'

type PermissionState = NotificationPermission | 'unsupported' | null

const STATUS_COPY: Record<Exclude<PermissionState, null>, string> = {
  granted: 'Attive su questo dispositivo',
  default: 'Non ancora attivate',
  denied: 'Bloccate dalle impostazioni del browser',
  unsupported: 'Non supportate da questo browser',
}

export function NotificationCard() {
  const [permission, setPermission] = useState<PermissionState>(null)

  useEffect(() => {
    setPermission(notificationsSupported() ? Notification.permission : 'unsupported')
  }, [])

  const enable = async () => {
    if (!notificationsSupported()) return
    const result = await Notification.requestPermission()
    setPermission(result)
    if (result === 'granted') {
      toast.success('Notifiche attivate', { description: 'Ti avviseremo prima di ogni prenotazione.' })
    } else if (result === 'denied') {
      toast.error('Notifiche bloccate', { description: 'Puoi riattivarle dalle impostazioni del sito.' })
    }
  }

  const test = async () => {
    const sent = await sendNotification(
      'Moin moin da Amburgo',
      'Le notifiche funzionano: ti avviseremo prima di voli, check-in e prenotazioni.',
      'test',
    )
    if (sent) toast.success('Notifica di prova inviata')
    else toast.error('Impossibile inviare la notifica', { description: 'Attiva prima le notifiche.' })
  }

  const granted = permission === 'granted'

  return (
    <section aria-labelledby="notifications-title" className="flex flex-col gap-5 rounded-2xl border bg-card p-5">
      <div className="flex items-start gap-4">
        <span
          className={`flex size-11 shrink-0 items-center justify-center rounded-full ${
            granted ? 'bg-accent text-accent-foreground' : 'bg-secondary text-muted-foreground'
          }`}
        >
          {permission === 'denied' || permission === 'unsupported' ? (
            <BellOff className="size-5" aria-hidden="true" />
          ) : (
            <BellRing className="size-5" aria-hidden="true" />
          )}
        </span>
        <div className="flex flex-col gap-1">
          <h2 id="notifications-title" className="text-base font-semibold">
            Notifiche del browser
          </h2>
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {permission ? STATUS_COPY[permission] : 'Verifica in corso…'}
          </p>
        </div>
      </div>

      {permission === 'unsupported' && (
        <p className="rounded-xl bg-secondary p-3 text-sm leading-relaxed text-pretty">
          Su iPhone le notifiche funzionano solo dopo aver aggiunto l’app alla schermata Home: tocca Condividi e poi “Aggiungi a Home”.
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        {!granted && (
          <Button
            size="lg"
            className="rounded-full"
            onClick={enable}
            disabled={permission === 'unsupported' || permission === 'denied' || permission === null}
          >
            <BellRing aria-hidden="true" />
            Attiva Notifiche
          </Button>
        )}
        <Button size="lg" variant="outline" className="rounded-full" onClick={test} disabled={!granted}>
          <Send aria-hidden="true" />
          Invia Notifica di Test
        </Button>
      </div>
    </section>
  )
}
