import { getAgency } from '@/lib/agency-server'
import { renderAppIcon } from '@/lib/pwa-icon'

export async function GET() {
  return renderAppIcon(512, await getAgency())
}
