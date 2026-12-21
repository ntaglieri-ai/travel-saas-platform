'use client'

import { useTripMeta } from '@/lib/trip-meta'
import { secureUrl, waLink } from '@/lib/desk'
import { Phone, ShieldCheck } from 'lucide-react'
import { useAgency } from '@/components/agency-provider'
import { telHref } from '@/lib/agency'

/** The agency's emergency line, one tap away. Hidden until a number is set in /dashboard/branding. */
export function AgencyContactCard() {
  const agency = useAgency()
  const p = useTripMeta().program?.desk?.profile || {}
  const links = [
    ['WhatsApp', waLink(p.whatsapp || '', 'Buongiorno, vorrei assistenza per il mio viaggio.')],
    ['Email', p.email && /^[^\s@?]+@[^\s@?]+$/.test(p.email) ? 'mailto:' + p.email : undefined],
    [
      'Instagram',
      p.instagram ? 'https://www.instagram.com/' + encodeURIComponent(p.instagram.replace(/^@/, '')) : undefined,
    ],
    ['Facebook', secureUrl(p.facebook)],
    ['Sito web', secureUrl(p.website)],
  ]
  if (!agency.emergencyPhone && !Object.values(p).some(Boolean)) return null

  return (
    <section
      aria-labelledby="agency-contact-title"
      className="rise-in flex flex-col gap-4 overflow-hidden rounded-3xl bg-primary p-5 text-primary-foreground"
    >
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-foreground/10">
          <ShieldCheck className="size-5 text-accent" aria-hidden="true" />
        </span>
        <div className="flex flex-col gap-1">
          <h2 id="agency-contact-title" className="font-serif text-2xl leading-none">
            Assistenza {agency.name}
          </h2>
          <p className="text-sm leading-relaxed text-primary-foreground/75 text-pretty">
            {p.slogan || 'Contatta la tua agenzia per assistenza.'} {p.address}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-3">
        {links.map(([label, href]) =>
          href ? (
            <a className="underline" key={label} href={href} target="_blank" rel="noreferrer">
              {label}
            </a>
          ) : null,
        )}
      </div>
      {agency.emergencyPhone && (
        <a
          href={telHref(agency.emergencyPhone)}
          className="flex h-12 items-center justify-center gap-2 rounded-full bg-accent text-base font-medium text-accent-foreground transition-opacity hover:opacity-90"
        >
          <Phone className="size-4" aria-hidden="true" />
          Chiama {agency.emergencyPhone}
        </a>
      )}
    </section>
  )
}
