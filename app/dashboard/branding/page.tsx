import type { Metadata } from 'next'
import { staffContext } from '@/lib/staff'
import { BrandingForm } from './branding-form'

export const metadata: Metadata = { title: 'Impostazioni agenzia' }

export default async function BrandingPage() {
  const staff = await staffContext()
  if (!staff?.admin) return <p>Solo gli amministratori possono modificare il marchio.</p>
  return <BrandingForm key={staff.agency.id} initialAgency={staff.agency} />
}
