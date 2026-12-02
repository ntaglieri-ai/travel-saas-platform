'use client'

import { Phone, ShieldCheck } from 'lucide-react'
import { useAgency } from '@/components/agency-provider'
import { telHref } from '@/lib/agency'

/** The agency's emergency line, one tap away. Hidden until a number is set in /dashboard/branding. */
export function AgencyContactCard() {
  const agency = useAgency()
  if (!agency.emergencyPhone) return null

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
            Un imprevisto in viaggio? Chiamaci: ti aiutiamo con voli, alloggi e cambi di programma.
          </p>
        </div>
      </div>
      <a
        href={telHref(agency.emergencyPhone)}
        className="flex h-12 items-center justify-center gap-2 rounded-full bg-accent text-base font-medium text-accent-foreground transition-opacity hover:opacity-90"
      >
        <Phone className="size-4" aria-hidden="true" />
        Chiama {agency.emergencyPhone}
      </a>
    </section>
  )
}
