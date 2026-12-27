import { redirect } from 'next/navigation'
import { staffSession } from '@/lib/staff'
import { MatisEntry } from '@/components/matis-entry'

export default async function Page() {
  const session = await staffSession()
  if (session?.member && !session.unavailable) redirect('/dashboard')
  return <MatisEntry />
}
