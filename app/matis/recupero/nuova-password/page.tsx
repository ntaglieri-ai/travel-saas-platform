import NewPassword from '@/app/recupero/nuova-password/page'
import { MatisEntry } from '@/components/matis-entry'

export const metadata = { title: 'Matis Travel · Nuova password', referrer: 'no-referrer' as const }

export default function Page() {
  return (
    <MatisEntry>
      <NewPassword />
    </MatisEntry>
  )
}
