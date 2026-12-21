import { ExternalLink, LogOut, ShieldX } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { BrandLogo } from '@/components/brand-logo'
import { DashboardNav } from '@/components/dashboard/dashboard-nav'
import { Button } from '@/components/ui/button'
import { staffContext, staffSession } from '@/lib/staff'
import { AgencyProvider } from '@/components/agency-provider'
import { PlatformHome } from './platform-home'
import { switchAgency, leaveAgency } from './switch'
import { signOut } from '../login/actions'

export const metadata: Metadata = {
  title: { default: 'Gestionale', template: '%s · Gestionale' },
  robots: { index: false, follow: false },
}

/** Every /dashboard page: signed-in agency staff only, in a desktop back-office shell. */
export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await staffSession()
  if (!session) redirect('/login?next=/dashboard')
  if (session.unavailable)
    return (
      <main className="p-8">Configurazione multi-agenzia non disponibile. Verifica la migrazione Supabase.</main>
    )
  const email = session.user.email ?? ''
  if (session.platform && !session.member) return <PlatformHome choices={session.choices} email={email} />
  if (!session.choices.length) return <NotAMember email={email} />
  const picker = (
    <form action={switchAgency} className="flex items-center gap-2 p-4">
      <select
        aria-label="Agenzia"
        name="agency"
        defaultValue={session.member?.agency_id}
        className="min-w-0 rounded-lg bg-background p-2 text-foreground"
      >
        {session.choices.map((m) => (
          <option key={m.agency_id} value={m.agency_id}>
            {m.name}
          </option>
        ))}
      </select>
      <Button type="submit" variant="secondary">
        Apri
      </Button>
    </form>
  )
  if (!session.member)
    return (
      <main className="mx-auto max-w-md py-16">
        <h1>Scegli agenzia</h1>
        {picker}
      </main>
    )
  const staff = await staffContext()
  if (!staff) return <NotAMember email={email} />
  const { agency } = staff

  return (
    <AgencyProvider key={agency.id} initialAgency={agency}>
      <div className="min-h-dvh lg:grid lg:grid-cols-[17rem_minmax(0,1fr)]">
        <aside className="bg-primary text-primary-foreground lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col">
          <div className="flex items-center justify-between gap-3 px-4 pt-[calc(env(safe-area-inset-top)+1rem)] pb-3 lg:px-5 lg:pt-6 lg:pb-8">
            <Link href="/dashboard" className="flex min-w-0 items-center gap-2.5">
              <BrandLogo logoUrl={agency.logoUrl} name={agency.name} className="h-7" />
              <span className="flex min-w-0 flex-col">
                <span className="truncate font-serif text-2xl leading-none tracking-tight">{agency.name}</span>
                <span className="mt-1 text-[10px] font-medium tracking-[0.24em] text-accent uppercase">
                  Gestionale
                </span>
              </span>
            </Link>
            <form action={signOut} className="lg:hidden">
              <button
                type="submit"
                className="flex size-9 items-center justify-center rounded-full text-primary-foreground/75 transition-colors hover:bg-primary-foreground/10 hover:text-primary-foreground"
              >
                <LogOut className="size-4" aria-hidden="true" />
                <span className="sr-only">Esci ({email})</span>
              </button>
            </form>
          </div>

          {session.platform ? (
            <form action={leaveAgency} className="px-5 pb-4">
              <button className="cursor-pointer text-sm underline underline-offset-4">
                ← Super Admin · Agenzie
              </button>
            </form>
          ) : (
            session.choices.length > 1 && picker
          )}
          <DashboardNav className="overflow-x-auto px-3 pb-3 lg:flex-1 lg:flex-col lg:overflow-visible lg:px-3 lg:pb-0" />

          <div className="hidden flex-col gap-3 border-t border-primary-foreground/10 p-4 lg:flex">
            <a
              href="/"
              className="flex items-center gap-2 rounded-xl px-2 py-1.5 text-sm text-primary-foreground/65 transition-colors hover:text-primary-foreground"
            >
              <ExternalLink className="size-4" aria-hidden="true" />
              Vedi il portale
            </a>
            <div className="flex items-center justify-between gap-2 rounded-xl bg-primary-foreground/5 px-3 py-2.5">
              <span className="min-w-0 truncate text-xs text-primary-foreground/75" title={email}>
                {email}
              </span>
              <form action={signOut}>
                <button
                  type="submit"
                  title="Esci"
                  className="flex size-8 items-center justify-center rounded-full text-primary-foreground/75 transition-colors hover:bg-primary-foreground/10 hover:text-primary-foreground"
                >
                  <LogOut className="size-4" aria-hidden="true" />
                  <span className="sr-only">Esci</span>
                </button>
              </form>
            </div>
          </div>
        </aside>

        <main className="mx-auto w-full max-w-6xl px-4 pt-8 pb-20 sm:px-8 lg:pt-12">{children}</main>
      </div>
    </AgencyProvider>
  )
}

function NotAMember({ email }: { email: string }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-6 px-4 py-12">
      <span className="flex size-12 items-center justify-center rounded-full bg-accent/10">
        <ShieldX className="size-5 text-accent" aria-hidden="true" />
      </span>
      <div className="flex flex-col gap-3">
        <p className="text-xs font-medium tracking-[0.24em] text-accent uppercase">Accesso in attesa</p>
        <h1 className="font-serif text-5xl leading-none text-balance">Account non ancora abilitato</h1>
        <p className="text-sm leading-relaxed text-muted-foreground text-pretty">
          Sei entrato come <span className="font-medium text-foreground">{email}</span>, ma questo account non è
          ancora collegato all’agenzia. Chiedi a un amministratore di aggiungerti allo staff.
        </p>
      </div>
      <form action={signOut}>
        <Button type="submit" variant="outline" size="lg" className="h-11 rounded-full px-5">
          Esci
        </Button>
      </form>
    </main>
  )
}
