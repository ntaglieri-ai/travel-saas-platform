import type { Metadata } from 'next'
import { getAgency } from '@/lib/agency-server'
import { SettingsForm } from './settings-form'

export const metadata: Metadata = {
  title: 'Impostazioni White-Label',
  robots: { index: false, follow: false },
}

export default async function SettingsPage() {
  const agency = await getAgency()
  return <SettingsForm initialAgency={agency} />
}
