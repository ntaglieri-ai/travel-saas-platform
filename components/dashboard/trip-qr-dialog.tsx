'use client'

import { Copy, Download, Loader2, Share2 } from 'lucide-react'
import QRCode from 'qrcode'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { useAgency } from '@/components/agency-provider'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { LUXURY_DEFAULT_COLORS, slugify, type Agency } from '@/lib/agency'
import { contrastRatio } from '@/lib/brand-colors'
import type { StaffTrip } from '@/lib/trips'

type TripQrDialogProps = {
  trip: StaffTrip | null
  url: string
  onOpenChange: (open: boolean) => void
}

/** QR modules must stay dark enough on white to scan: fall back to navy for light brands. */
const qrInk = (agency: Agency) =>
  contrastRatio(agency.primaryColor, '#FFFFFF') >= 4.5 ? agency.primaryColor : LUXURY_DEFAULT_COLORS.primary

export function TripQrDialog({ trip, url, onOpenChange }: TripQrDialogProps) {
  const agency = useAgency()
  const [svg, setSvg] = useState('')
  const [busy, setBusy] = useState(false)
  const ink = qrInk(agency)

  useEffect(() => {
    if (!trip || !url) return
    let cancelled = false
    QRCode.toString(url, { type: 'svg', errorCorrectionLevel: 'M', margin: 0, color: { dark: ink, light: '#0000' } })
      .then((markup) => !cancelled && setSvg(markup))
      .catch(() => !cancelled && setSvg(''))
    return () => {
      cancelled = true
    }
  }, [trip, url, ink])

  const fileName = trip ? `${slugify(agency.name)}-${trip.slug}.png` : 'viaggio.png'

  const download = async () => {
    if (!trip) return
    setBusy(true)
    try {
      const blob = await renderCard({ agency, trip, url, ink })
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = fileName
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 1000)
    } catch {
      toast.error('Download non riuscito', { description: 'Riprova, oppure copia il link.' })
    } finally {
      setBusy(false)
    }
  }

  const share = async () => {
    if (!trip) return
    setBusy(true)
    try {
      const blob = await renderCard({ agency, trip, url, ink })
      const file = new File([blob], fileName, { type: 'image/png' })
      const text = `Il tuo viaggio a ${trip.destination} con ${agency.name}`
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: text, text: `${text}: ${url}` })
      } else {
        await navigator.share({ title: text, text, url })
      }
    } catch (error) {
      if ((error as Error)?.name !== 'AbortError') toast.error('Condivisione non riuscita')
    } finally {
      setBusy(false)
    }
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      toast.success('Link copiato')
    } catch {
      toast.error('Copia non riuscita')
    }
  }

  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function'

  return (
    <Dialog open={Boolean(trip)} onOpenChange={onOpenChange}>
      <DialogContent className="gap-6 p-6 text-foreground sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-serif text-3xl font-normal">QR del viaggio</DialogTitle>
          <DialogDescription>
            Il cliente lo inquadra con la fotocamera e si ritrova nel suo viaggio. Vale come il link: non pubblicarlo.
          </DialogDescription>
        </DialogHeader>

        {trip && (
          <figure className="flex flex-col items-center gap-4 rounded-3xl border bg-white p-6 text-center text-slate-900">
            <p className="text-[11px] font-medium tracking-[0.24em] uppercase" style={{ color: agency.accentColor }}>
              {agency.name}
            </p>
            <div
              className="aspect-square w-full max-w-60 [&>svg]:size-full"
              role="img"
              aria-label={`QR code del viaggio di ${trip.clientName}`}
              dangerouslySetInnerHTML={{ __html: svg }}
            />
            <figcaption className="flex flex-col gap-1">
              <span className="font-serif text-3xl leading-none">{trip.destination}</span>
              <span className="text-sm text-slate-500">{trip.clientName}</span>
            </figcaption>
          </figure>
        )}

        <div className="grid gap-2 sm:grid-cols-3">
          <Button type="button" className="h-11 rounded-full" onClick={download} disabled={busy || !svg}>
            {busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Download aria-hidden="true" />}
            Scarica PNG
          </Button>
          {canShare && (
            <Button type="button" variant="outline" className="h-11 rounded-full" onClick={share} disabled={busy || !svg}>
              <Share2 aria-hidden="true" />
              Condividi
            </Button>
          )}
          <Button type="button" variant="outline" className="h-11 rounded-full" onClick={copy}>
            <Copy aria-hidden="true" />
            Copia link
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

/* ---------- branded PNG ---------- */

const CARD = { width: 1080, height: 1350 }

function fontFamily(className: string) {
  const probe = document.createElement('span')
  probe.className = className
  probe.style.position = 'absolute'
  probe.style.visibility = 'hidden'
  document.body.append(probe)
  const family = getComputedStyle(probe).fontFamily
  probe.remove()
  return family
}

function fitText(ctx: CanvasRenderingContext2D, text: string, font: (size: number) => string, size: number, max: number) {
  let current = size
  ctx.font = font(current)
  while (ctx.measureText(text).width > max && current > 24) {
    current -= 4
    ctx.font = font(current)
  }
}

async function renderCard({ agency, trip, url, ink }: { agency: Agency; trip: StaffTrip; url: string; ink: string }) {
  await document.fonts.ready
  const serif = fontFamily('font-serif')
  const sans = fontFamily('font-sans')

  const canvas = document.createElement('canvas')
  canvas.width = CARD.width
  canvas.height = CARD.height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('canvas unavailable')

  // Brand band on top, white card below for a reliable scan.
  ctx.fillStyle = agency.primaryColor
  ctx.fillRect(0, 0, CARD.width, CARD.height)
  ctx.fillStyle = '#FFFFFF'
  ctx.beginPath()
  ctx.roundRect(72, 250, CARD.width - 144, CARD.height - 322, 48)
  ctx.fill()

  ctx.textAlign = 'center'
  ctx.fillStyle = contrastRatio(agency.primaryColor, '#F8FAFC') >= 3 ? '#F8FAFC' : '#0F172A'
  fitText(ctx, agency.name, (size) => `${size}px ${serif}`, 84, CARD.width - 160)
  ctx.fillText(agency.name, CARD.width / 2, 150)
  ctx.fillStyle = agency.accentColor
  ctx.font = `600 26px ${sans}`
  ctx.fillText('IL TUO VIAGGIO', CARD.width / 2, 204)

  const qr = document.createElement('canvas')
  await QRCode.toCanvas(qr, url, {
    errorCorrectionLevel: 'M',
    margin: 0,
    width: 620,
    color: { dark: ink, light: '#FFFFFF' },
  })
  ctx.drawImage(qr, (CARD.width - 620) / 2, 330, 620, 620)

  ctx.fillStyle = '#0F172A'
  fitText(ctx, trip.destination, (size) => `${size}px ${serif}`, 96, CARD.width - 220)
  ctx.fillText(trip.destination, CARD.width / 2, 1068)
  ctx.fillStyle = '#64748B'
  ctx.font = `34px ${sans}`
  ctx.fillText(trip.clientName, CARD.width / 2, 1124)
  ctx.fillStyle = agency.accentColor
  ctx.fillRect(CARD.width / 2 - 40, 1168, 80, 4)
  ctx.fillStyle = '#64748B'
  ctx.font = `26px ${sans}`
  ctx.fillText('Inquadra il codice con la fotocamera del telefono', CARD.width / 2, 1222)

  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('empty image'))), 'image/png'),
  )
}
