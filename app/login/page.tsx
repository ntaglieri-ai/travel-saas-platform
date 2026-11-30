import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { createSessionClient, safeNextPath } from '@/lib/supabase-session'
import { LoginForm } from './login-form'

export const metadata: Metadata = {
  title: 'Accesso agenzia',
  robots: { index: false, follow: false },
}

type LoginPageProps = { searchParams: Promise<{ next?: string; error?: string }> }

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams
  const next = safeNextPath(params.next)

  const supabase = await createSessionClient()
  const user = supabase ? (await supabase.auth.getUser()).data.user : null
  if (user) redirect(next)

  return <LoginForm next={next} linkError={params.error === 'link'} />
}
