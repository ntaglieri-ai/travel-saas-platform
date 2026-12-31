'use client'
import { isMatis } from '@/lib/matis'
import { MatisMark } from './matis-mark'
import { useAgency } from '@/components/agency-provider'
import { BrandLogo } from '@/components/brand-logo'
import { CalendarDays, BookOpen, House } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
export function DeskHeader({ admin, children }: { admin: boolean; children: React.ReactNode }) {
  const agency = useAgency()
  const path = usePathname(),
    home = path === '/dashboard',
    section = path.split('/')[2],
    detail = path.split('/').length > 3
  const title =
    (
      {
        catalogo: 'Soluzioni viaggio',
        clienti: 'CRM clienti',
        itinerari: 'CRM viaggi',
        proposte: 'CRM proposte',
        branding: 'Impostazioni Agenzia, Brand & Canali',
      } as Record<string, string>
    )[section] || 'Area di lavoro'
  return (
    <header>
      <div className="brand-area">
        <Link className="logo" aria-label="Home" href="/dashboard">
          {isMatis(agency.name) ? (
            <MatisMark />
          ) : (
            <>
              <BrandLogo logoUrl={agency.logoUrl} name={agency.name} />
              <b className="truncate max-w-[42vw]">{agency.name}</b>
            </>
          )}
        </Link>
        <span className="divider">|</span>
        <span className="page-indicator">
          {home ? (
            <>
              <CalendarDays size={16} />
              {new Intl.DateTimeFormat('it-IT', { dateStyle: 'full', timeZone: 'Europe/Rome' }).format(
                new Date(),
              )}
            </>
          ) : (
            title
          )}
        </span>
      </div>
      <div className="header-actions">
        {!home && (
          <Link className="action-link desk-home-link" aria-label="Home" href="/dashboard">
            <House size={16}/><span>Home</span>
          </Link>
        )}
        {home && admin && !isMatis(agency.name) && (
          <Link className="action-link" href="/dashboard/branding">
            Configura agenzia
          </Link>
        )}
        {isMatis(agency.name) && section !== 'catalogo' && (
          <Link className="action-link desk-catalog" aria-label="Catalogo" href="/dashboard/catalogo"><BookOpen size={16}/><span>Catalogo</span></Link>
        )}
        {!isMatis(agency.name) && section === 'clienti' && (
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
              + Nuovo itinerario
            </button>
          ))}
        {section === 'branding' && admin && (
          <button form="desk-settings" className="btn-primary" type="submit">
            Salva impostazioni
          </button>
        )}
        {children}
      </div>
    </header>
  )
}
