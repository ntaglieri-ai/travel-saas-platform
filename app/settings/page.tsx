import { ShieldX } from 'lucide-react'
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { AGENCY_ID } from '@/lib/agency'
import { getAgency } from '@/lib/agency-server'
import { createSessionClient } from '@/lib/supabase-session'
import { Button } from '@/components/ui/button'
import { signOut } from '../login/actions'
import { SettingsForm } from './settings-form'
import { TripLinks, type TripLink } from './trip-links'

export const metadata: Metadata = {
  title: 'Impostazioni White-Label',
  robots: { index: false, follow: false },
}

export default async function SettingsPage() {
  const supabase = await createSessionClient()
  const user = supabase ? (await supabase.auth.getUser()).data.user : null
  if (!supabase || !user) redirect('/login?next=/settings')

  const { data: membership } = await supabase
    .from('agency_members')
    .select('role')
    .eq('agency_id', AGENCY_ID)
    .eq('user_id', user.id)
    .maybeSingle()

  if (!membership) return <NotAMember email={user.email ?? ''} />

  const [agency, { data: tripRows }] = await Promise.all([
    getAgency(),
    supabase
      .from('trips')
      .select('id, client_name, destination, access_token')
      .eq('agency_id', AGENCY_ID)
      .order('created_at', { ascending: false }),
  ])
  const trips: TripLink[] = (tripRows ?? []).map((row) => ({
    id: row.id,
    clientName: row.client_name,
    destination: row.destination,
    token: row.access_token,
  }))

  return (
    <SettingsForm initialAgency={agency} userEmail={user.email ?? ''}>
      <TripLinks trips={trips} />
    </SettingsForm>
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
          Sei entrato come <span className="font-medium text-foreground">{email}</span>, ma questo account non è ancora
          collegato all’agenzia. Chiedi a un amministratore di aggiungerti allo staff.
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
