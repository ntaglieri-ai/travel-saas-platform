import { isMatis } from '@/lib/matis'
import type { Metadata } from 'next'
import { getAgency } from '@/lib/agency-server'
import { identityId } from '@/lib/identity'
import { notFound, redirect } from 'next/navigation'
import { createSessionClient, safeNextPath } from '@/lib/supabase-session'
import { LoginForm } from './login-form'

export const metadata: Metadata = {
  title: 'Accesso agenzia',
  robots: { index: false, follow: false },
}

type LoginPageProps = { searchParams: Promise<{ agenzia?: string; next?: string; error?: string }> }

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams
  const id = identityId(params.agenzia)
  if (params.agenzia && (!id || (await getAgency()).id !== id)) notFound()
  if (id && isMatis((await getAgency()).name)) redirect('/matis')
  const next = id ? '/dashboard/avvio/' + id : safeNextPath(params.next)

  const supabase = await createSessionClient()
  const user = supabase ? (await supabase.auth.getUser()).data.user : null
  if (user) redirect(next)

  return <LoginForm next={next} linkError={params.error === 'link'} />
}
