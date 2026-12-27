import { examples } from '../esempi'
import { DeskHome } from '@/components/dashboard/desk-home'
import { MatisMark } from '@/components/dashboard/matis-mark'
import { CatalogDesk } from '@/app/dashboard/catalogo/catalog-desk'
import { matis } from '@/lib/matis'
export const metadata = { title: 'Matis Travel · Area operatore' }
export default async function Page({ searchParams }: { searchParams: Promise<{ modulo?: string }> }) {
  const catalog = (await searchParams).modulo === 'catalogo'
  return (
    <div className="vd-desk mt-area">
      <header>
        <a href="/matis/area">
          <MatisMark />
        </a>
        <nav className="header-actions">
          <a className="action-link" href={catalog ? '/matis/area' : '/matis/area?modulo=catalogo'}>
            {catalog ? 'Home' : 'Offerte'}
          </a>
          <a className="btn-primary" href="/matis/viaggio">
            Vista viaggiatore
          </a>
          <a href="/matis">Esci</a>
        </nav>
      </header>
      <main className="vd-main">
        <p className="example-note">Demo Matis Travel · Modifiche temporanee, nessun invio.</p>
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
          <DeskHome brand={{ ...matis, color: matis.primaryColor }} offers={examples} />
        )}
      </main>
    </div>
  )
}
