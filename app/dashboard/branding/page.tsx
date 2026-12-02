import type { Metadata } from 'next'
import { getAgency } from '@/lib/agency-server'
import { BrandingForm } from './branding-form'

export const metadata: Metadata = { title: 'Brand & White-Label' }

export default async function BrandingPage() {
  return <BrandingForm initialAgency={await getAgency()} />
}
