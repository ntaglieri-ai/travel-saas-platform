import { CRM, type Filters } from '@/components/dashboard/crm'

export default function Page({ searchParams }: {searchParams: Promise<Filters>}) {
  return <CRM searchParams={searchParams} proposalsOnly />
}
