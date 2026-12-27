'use client'
import { isMatis } from '@/lib/matis'
import { MatisMark } from './matis-mark'
import { useAgency } from '@/components/agency-provider'
import { BrandLogo } from '@/components/brand-logo'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
export function DeskHeader({ admin }: { admin: boolean }) {
  const agency = useAgency()
  const path = usePathname(),
    home = path === '/dashboard',
    section = path.split('/')[2],
    detail = path.split('/').length > 3
  const title =
    (
      {
        catalogo: 'Offerte e pacchetti',
        clienti: 'CRM Clienti, Viaggi & Portali Operativi',
        itinerari: 'Editor Itinerario',
        branding: 'Impostazioni Agenzia, Brand & Canali',
      } as Record<string, string>
    )[section] || 'Home Operativa Agenzia'
  return (
    <header>
      <div className="brand-area">
        <Link className="logo" href="/dashboard">
          {isMatis(agency.name) && !agency.logoUrl ? (
            <MatisMark />
          ) : (
            <>
              <BrandLogo logoUrl={agency.logoUrl} name={agency.name} />
              <b className="truncate max-w-[42vw]">{agency.name}</b>
            </>
          )}
        </Link>
        <span className="divider">|</span>
        <span className="page-indicator">{title}</span>
      </div>
      <div className="header-actions">
        {!home && (
          <Link className="action-link" href="/dashboard">
            ← Home
          </Link>
        )}
        {home && admin && (
          <Link className="action-link" href="/dashboard/branding">
            Configura agenzia
          </Link>
        )}
        {home && (
          <Link className="btn-primary" href="/dashboard/itinerari?nuovo=1">
            + Nuovo Itinerario
          </Link>
        )}
        {section === 'clienti' && (
          <Link className="btn-primary" href="/dashboard/catalogo">
            Scegli dal catalogo
          </Link>
        )}
        {section === 'itinerari' &&
          (detail ? (
            <a href="#condividi" className="btn-send">
              Condividi itinerario
            </a>
          ) : (
            <button className="btn-primary" onClick={() => document.getElementById('create-trip')?.click()}>
              + Nuovo Itinerario
            </button>
          ))}
        {section === 'branding' && admin && (
          <button form="desk-settings" className="btn-primary" type="submit">
            Salva impostazioni
          </button>
        )}
      </div>
    </header>
  )
}
