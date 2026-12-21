'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
export function DeskHeader({ admin }: { admin: boolean }) {
  const path = usePathname(),
    home = path === '/dashboard',
    section = path.split('/')[2],
    detail = path.split('/').length > 3
  const title =
    (
      {
        catalogo: 'Catalogo Promozioni & Pacchetti Standard',
        clienti: 'CRM Clienti, Viaggi & Portali Operativi',
        itinerari: 'Editor Itinerario',
        branding: 'Impostazioni Agenzia, Brand & Canali',
      } as Record<string, string>
    )[section] || 'Home Operativa Agenzia'
  return (
    <header>
      <div className="brand-area">
        <Link className="logo" href="/dashboard">
          🧭{' '}
          <b>
            Voyage<span>Desk</span>
          </b>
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
            ⚙️ Configura Agenzia
          </Link>
        )}
        {home && (
          <Link className="btn-primary" href="/dashboard/itinerari?nuovo=1">
            + Nuovo Itinerario
          </Link>
        )}
        {section === 'catalogo' && (
          <button className="btn-primary" onClick={() => document.getElementById('new-offers')?.click()}>
            + Nuova Offerta
          </button>
        )}
        {section === 'clienti' && (
          <Link className="btn-primary" href="/dashboard/catalogo">
            ✨ Scegli da Catalogo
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
