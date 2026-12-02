import { getAgency } from '@/lib/agency-server'
import { renderAppIcon } from '@/lib/pwa-icon'

// A route handler rather than the apple-icon.tsx convention, which is rendered once at
// build time: this one follows the agency colors saved in /dashboard/branding.
export async function GET() {
  return renderAppIcon(180, await getAgency())
}
