import { ArrowUpRight, Building2 } from 'lucide-react'
import { signOut } from '../login/actions'
import { switchAgency } from './switch'
import { CreateAgency } from './create-agency'

export function PlatformHome({
  choices,
  email,
}: {
  choices: { agency_id: string; name: string }[]
  email: string
}) {
  return (
    <main className="mx-auto min-h-screen max-w-5xl px-6 py-10">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b pb-6">
        <span className="font-serif text-3xl">VoyageDesk</span>
        <form action={signOut} className="flex flex-wrap items-center gap-4 text-sm">
          <span>{email}</span>
          <button className="cursor-pointer underline">Esci</button>
        </form>
      </header>
      <p className="mt-14 text-xs font-medium uppercase tracking-[.25em] text-accent">Super Admin</p>
      <h1 className="mb-9 mt-3 font-serif text-6xl">Agenzie</h1>
      <div className="grid items-start gap-8 md:grid-cols-[1.4fr_1fr]">
        <section aria-label="Elenco agenzie" className="grid gap-3">
          {!choices.length && (
            <div className="rounded-3xl border border-dashed p-8">
              <Building2 className="mb-6 text-accent" />
              <h2 className="font-serif text-3xl">Nessuna agenzia</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Crea la prima agenzia per personalizzare il marchio e preparare i viaggi di prova.
              </p>
            </div>
          )}
          {choices.map((c) => (
            <form action={switchAgency} key={c.agency_id}>
              <button
                name="agency"
                value={c.agency_id}
                className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border bg-card p-5 text-left hover:border-accent"
              >
                <span className="font-serif text-3xl wrap-anywhere">{c.name}</span>
                <ArrowUpRight className="shrink-0" />
              </button>
            </form>
          ))}
        </section>
        <CreateAgency />
      </div>
    </main>
  )
}
