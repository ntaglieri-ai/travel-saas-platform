import { RecoveryLanding } from '@/components/recovery-landing'
import { BellRing, Map, Smartphone } from 'lucide-react'
import { BrandLogo } from '@/components/brand-logo'
import { OpenTripForm } from '@/components/portal/open-trip-form'
import { ResumeTrip } from '@/components/portal/resume-trip'
import { notFound } from 'next/navigation'
import { identityId } from '@/lib/identity'
import { headers } from 'next/headers'
import { getAgency } from '@/lib/agency-server'
import { DEFAULT_TRIP_COVER } from '@/lib/trip-covers'

const TRAVELLER_PERKS = [
  { icon: Map, label: 'Itinerario giorno per giorno' },
  { icon: BellRing, label: 'Promemoria prima di voli e check-in' },
  { icon: Smartphone, label: 'Funziona anche offline' },
]

export default async function PortalPage() {
  const agency = await getAgency()
  if (identityId((await headers()).get('x-vd-shell')) && !agency.id) notFound()
  const specific = (await headers()).get('x-vd-shell') === agency.id

  return (
    <RecoveryLanding>
    <div className="flex min-h-dvh flex-col">
      <header className="relative isolate overflow-hidden bg-primary text-primary-foreground">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={DEFAULT_TRIP_COVER.url}
          alt=""
          className="absolute inset-0 -z-10 size-full object-cover opacity-35"
          fetchPriority="high"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-gradient-to-b from-primary/60 via-primary/80 to-primary"
        />

        <div className="mx-auto flex max-w-5xl items-center gap-2.5 px-4 pt-[calc(env(safe-area-inset-top)+1rem)] sm:px-6">
          <BrandLogo logoUrl={agency.logoUrl} name={agency.name} className="h-7" />
          <span className="truncate font-serif text-2xl leading-none tracking-tight">{agency.name}</span>
        </div>

        <div className="rise-in mx-auto flex max-w-5xl flex-col gap-4 px-4 pt-16 pb-28 sm:px-6 sm:pt-24 sm:pb-36">
          <p className="text-xs font-medium tracking-[0.28em] text-accent uppercase">Diario di viaggio</p>
          <h1 className="max-w-3xl font-serif text-5xl leading-[0.95] text-balance sm:text-7xl">
            Il viaggio, in un unico posto.
          </h1>
          <p className="max-w-xl text-base leading-relaxed text-primary-foreground/75 text-pretty">
            Voli, hotel, prenotazioni e luoghi da non perdere,{' '}
            {agency.id ? 'curati da ' + agency.name : 'preparati per te'} e sempre in tasca.
          </p>
        </div>
      </header>

      <main className="mx-auto -mt-16 grid w-full max-w-2xl flex-1 gap-6 px-4 pb-16 sm:-mt-20 sm:px-6 ">
        <section
          aria-labelledby="traveller-title"
          className="rise-in flex flex-col gap-6 rounded-3xl border bg-card p-6 shadow-[0_24px_60px_-32px_rgba(15,23,42,0.45)] sm:p-8"
        >
          <div className="flex flex-col gap-2">
            <p className="font-serif text-sm text-accent italic">Per il viaggiatore</p>
            <h2 id="traveller-title" className="font-serif text-4xl leading-none">
              Apri il tuo itinerario
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground text-pretty">
              Inserisci il codice e il PIN ricevuti dall’agenzia: il viaggio si apre sul telefono e resta
              disponibile anche senza connessione.
            </p>
          </div>

          {!specific && <ResumeTrip />}
          <OpenTripForm />

          <ul className="flex flex-wrap gap-2 border-t pt-5" aria-label="Cosa trovi nell’app">
            {TRAVELLER_PERKS.map(({ icon: Icon, label }) => (
              <li
                key={label}
                className="flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1.5 text-xs font-medium text-muted-foreground"
              >
                <Icon className="size-3.5 text-accent" aria-hidden="true" />
                {label}
              </li>
            ))}
          </ul>
        </section>
      </main>

      <footer className="mx-auto w-full max-w-5xl px-4 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] text-xs text-muted-foreground sm:px-6">
        © {agency.name} · Foto di copertina: {DEFAULT_TRIP_COVER.credit}
      </footer>
    </div>
    </RecoveryLanding>
  )
}
