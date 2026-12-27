import './desk.css'
import './studio.css'
import { DeskHeader } from '@/components/dashboard/desk-header'
import { ShieldX, LogOut, ExternalLink } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { BrandLogo } from '@/components/brand-logo'
import { DashboardNav } from '@/components/dashboard/dashboard-nav'
import { Button } from '@/components/ui/button'
import { staffContext, staffSession } from '@/lib/staff'
import { AgencyProvider } from '@/components/agency-provider'
import { signOut } from '../login/actions'

export const metadata: Metadata = {
  title: { default: 'Matis Travel', template: '%s · Matis Travel' },
  robots: { index: false, follow: false },
}

/** Every /dashboard page: signed-in agency staff only, in a desktop back-office shell. */
export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await staffSession()
  if (!session) redirect('/matis')
  if (session.unavailable)
    return <main className="p-8">Servizio temporaneamente non disponibile. Riprova tra poco.</main>
  const email = session.user.email ?? ''
  if (!session.member) return <NotAMember email={email} />
  const staff = await staffContext()
  if (!staff) return <NotAMember email={email} />
  const { agency } = staff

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
            <div className="desk-session flex items-center px-4 py-2 gap-3 lg:mt-auto lg:flex-wrap whitespace-nowrap">
              <a href={'/?agenzia=' + agency.id} className="text-xs">
                <ExternalLink size={16} /> Portale
              </a>
              <form action={signOut}>
                <button title={email} className="text-xs">
                  <LogOut size={16} /> Esci
                </button>
              </form>
            </div>
            <Link href="/dashboard" className="sidebar-footer">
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
                  {agency.profile?.address?.split(',').pop()?.trim() || 'Area di lavoro'}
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
