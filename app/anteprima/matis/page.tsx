import '../../dashboard/desk.css'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { DeskHome } from '@/components/dashboard/desk-home'
import { DashboardNav } from '@/components/dashboard/dashboard-nav'
import { MatisMark } from '@/components/dashboard/matis-mark'
import { CatalogDesk } from '@/app/dashboard/catalogo/catalog-desk'
import { brandCssVars } from '@/lib/brand-colors'
import { matis } from '@/lib/matis'
import type { Offer } from '@/lib/catalog'

export const metadata = {
  title: 'Matis Travel · Anteprima gestionale',
  robots: { index: false, follow: false },
}
const examples: Offer[] = [
  {
    id: 'weekend',
    title: 'Tre giorni a Parigi',
    destination: 'Parigi, Francia',
    category: 'Capitali & Weekend',
    departure: '2027-03-19',
    expires: '2027-02-20',
    days: 3,
    price: 495,
    seats: 8,
    status: 'Pubblicata',
    highlights: 'Volo e hotel in centro',
    photo: 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=900&q=80',
    description: 'Due notti con colazione, volo da Roma e visita guidata a Montmartre.',
  },
  {
    id: 'group',
    title: 'Santorini in gruppo',
    destination: 'Santorini, Grecia',
    category: 'Viaggi di gruppo',
    departure: '2027-05-08',
    expires: '2027-04-15',
    days: 5,
    price: 849,
    seats: 24,
    status: 'Bozza',
    highlights: 'Partenza da Avezzano',
    photo: 'https://images.unsplash.com/photo-1533105079780-92b9be482077?w=900&q=80',
    description:
      'Trasferimento da Avezzano a Fiumicino, volo, quattro notti con colazione e visita guidata di Oia.',
  },
  {
    id: 'honeymoon',
    title: 'Luna di miele alle Maldive',
    destination: 'Atollo di Malé',
    category: 'Viaggi di nozze',
    departure: '2027-06-11',
    expires: '2027-05-01',
    days: 9,
    price: 2650,
    seats: null,
    status: 'Pubblicata',
    highlights: 'Sette notti sul mare',
    photo: 'https://images.unsplash.com/photo-1514282401047-d79a71a590e8?w=900&q=80',
    description: 'Volo intercontinentale, trasferimento in barca e soggiorno in villa con pensione completa.',
  },
]
export default async function Preview({ searchParams }: { searchParams: Promise<{ modulo?: string }> }) {
  if (process.env.VERCEL_ENV !== 'preview' && process.env.NODE_ENV !== 'development') notFound()
  const catalog = (await searchParams).modulo === 'catalogo'
  return (
    <div className="vd-desk" style={brandCssVars(matis)}>
      <header>
        <div className="brand-area">
          <Link href="/anteprima/matis">
            <MatisMark />
          </Link>
          <span className="page-indicator">Area di lavoro · Avezzano</span>
        </div>
        <div className="header-actions">
          {catalog && (
            <Link href="/anteprima/matis" className="action-link">
              ← Home
            </Link>
          )}
          <Link className="btn-primary" href="/dashboard">
            Accedi
          </Link>
        </div>
      </header>
      <div className="workspace">
        <aside className="sidebar">
          <div className="sidebar-top">
            <p className="nav-label">Menu principale</p>
            <DashboardNav previewPage={catalog ? '/dashboard/catalogo' : '/dashboard'} />
          </div>
        </aside>
        <main className="vd-main">
          <p className="example-note">
            {catalog
              ? 'Scegli “Simula preventivo” per personalizzare la proposta e vedere l’anteprima cliente. Nessun invio.'
              : 'Demo Matis Travel · Le bozze restano in questa pagina fino alla ricarica. Nessun invio.'}
          </p>
          {catalog ? (
            <CatalogDesk
              preview
              initial={examples}
              agency="preview"
              brand={matis.name}
              today={new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Rome' }).format(new Date())}
              clients={[]}
              trips={[]}
              shares={[]}
            />
          ) : (
            <DeskHome brand={{...matis,color:matis.primaryColor}} offers={examples} />
          )}
        </main>
      </div>
    </div>
  )
}
