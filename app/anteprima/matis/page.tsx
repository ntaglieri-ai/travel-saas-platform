import { redirect } from 'next/navigation'
export default async function Preview({ searchParams }: { searchParams: Promise<{ modulo?: string }> }) {
  redirect((await searchParams).modulo === 'catalogo' ? '/matis/area?modulo=catalogo' : '/matis/area')
}
