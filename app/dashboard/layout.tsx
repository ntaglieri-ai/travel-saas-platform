import './desk.css'
import './studio.css'
import { DeskHeader } from '@/components/dashboard/desk-header'
import { ShieldX, LogOut, ExternalLink } from 'lucide-react'
import type { Metadata } from 'next'
import './matis-desk.css'
import { redirect } from 'next/navigation'
import { isMatis } from '@/lib/matis'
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
      <div className={isMatis(agency.name) ? "vd-desk matis-desk" : "vd-desk"}>
        <DeskHeader admin={staff.admin}>
            <div className="desk-session">
              <a aria-label="Portale" href={'/?agenzia=' + agency.id} className="text-xs">
                <ExternalLink size={16} /><span>Portale</span>
              </a>
              <form action={signOut}>
                <button aria-label="Esci" title={email} className="text-xs">
                  <LogOut size={16} /><span>Esci</span>
                </button>
              </form>
            </div>
        </DeskHeader>
        {process.env.NEXT_PUBLIC_LOCAL_DESK === '1' && (
          <div className="bg-amber-50 p-2 text-center text-xs text-amber-950">
            Archivio locale · I viaggi sono consultabili solo su questo PC. I servizi esterni richiedono
            Internet.
          </div>
        )}
        <div className="workspace">
          <aside className="sidebar">
            <div className="sidebar-top">
              <DashboardNav />
            </div>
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
