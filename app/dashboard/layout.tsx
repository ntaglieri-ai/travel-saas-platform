import { isMatis } from '@/lib/matis'
import './desk.css'
import { DeskInstall } from '@/components/dashboard/desk-install'
import { DeskHeader } from '@/components/dashboard/desk-header'
import { ShieldX } from 'lucide-react'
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
    return <main className="p-8">Servizio temporaneamente non disponibile. Riprova tra poco.</main>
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
  const matis = isMatis(agency.name)

  return (
    <AgencyProvider key={agency.id} initialAgency={agency}>
      <div className="vd-desk">
        <DeskHeader admin={staff.admin} />
        {process.env.NEXT_PUBLIC_LOCAL_DESK === '1' && (
          <div className="bg-amber-50 p-2 text-center text-xs text-amber-950">
            Archivio locale · I viaggi sono consultabili solo su questo PC. I servizi esterni richiedono
            Internet.
          </div>
        )}
        <div className="workspace">
          <aside className="sidebar">
            <div className="sidebar-top">
              <p className="nav-label">Menu Principale</p>
              <DashboardNav />
            </div>
            <div className="flex items-center px-4 py-2 gap-3 lg:mt-auto lg:flex-wrap whitespace-nowrap">
              {!matis &&
                (session.platform ? (
                  <form action={leaveAgency}>
                    <button className="text-xs text-slate-300">← Agenzie</button>
                  </form>
                ) : (
                  session.choices.length > 1 && picker
                ))}
              {!matis && <DeskInstall />}
              <a href={'/?agenzia=' + agency.id} className="text-xs">
                Portale ↗
              </a>
              <form action={signOut}>
                <button title={email} className="text-xs">
                  Esci
                </button>
              </form>
            </div>
            <Link href={matis ? '/dashboard' : '/dashboard/branding'} className="sidebar-footer">
              <span className="avatar">
                {agency.logoUrl ? (
                  <BrandLogo logoUrl={agency.logoUrl} name={agency.name} />
                ) : (
                  agency.name
                    .split(' ')
                    .map((x) => x[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase()
                )}
              </span>
              <div className="min-w-0">
                <strong className="block truncate text-white">{agency.name}</strong>
                <span className="text-[11px] text-slate-400">
                  {agency.profile?.address?.split(',').pop()?.trim()} · Area di lavoro
                </span>
              </div>
            </Link>
          </aside>
          <main className="vd-main">{children}</main>
        </div>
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
          Sei entrato come <span className="font-medium text-foreground">{email}</span>, ma questo account non
          è ancora collegato all’agenzia. Chiedi a un amministratore di aggiungerti allo staff.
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
