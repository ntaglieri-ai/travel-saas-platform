import { DeskHome } from '@/components/dashboard/desk-home'
import { staffContext } from '@/lib/staff'
export default async function Dashboard() {
  const staff = await staffContext()
  if (!staff) return null
  const { count, error } = await staff.db
    .from('trips')
    .select('id', { head: true, count: 'exact' })
    .eq('agency_id', staff.agency.id)
  return <DeskHome name={staff.agency.name} count={error ? null : count} />
}
