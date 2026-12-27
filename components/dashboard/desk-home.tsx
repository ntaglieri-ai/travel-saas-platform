import Link from 'next/link'
import { ArrowUpRight, MapPinned, Tags, Users, Palette, Route } from 'lucide-react'
const photos =
  process.env.NEXT_PUBLIC_LOCAL_DESK === '1'
    ? [
        '/images/speicherstadt.png',
        '/images/landungsbruecken.png',
        '/images/elbphilharmonie.png',
        '/images/speicherstadt.png',
      ]
    : [
        'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1000&q=80',
        'https://images.unsplash.com/photo-1436491865332-7a61a109cc05?auto=format&fit=crop&w=1000&q=80',
        'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=1000&q=80',
        'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1000&q=80',
      ]
const modules = [
  [
    'catalogo',
    'Offerte e pacchetti',
    'Catalogo Promozioni',
    'Prepara proposte, confronta le quote e crea un preventivo.',
  ],
  [
    'clienti',
    'Clienti e pratiche',
    'CRM Clienti & Portali',
    'Segui richieste, pagamenti e scadenze dei passaporti.',
  ],
  [
    'itinerari',
    'Programma di viaggio',
    'Editor Itinerario',
    'Pianifica le tappe e allega biglietti, documenti e voucher.',
  ],
  [
    'branding',
    'Identità e contatti',
    'Impostazioni Agenzia',
    'Gestisci marchio, recapiti e collegamenti ai fornitori.',
  ],
]
const icons = [Tags, Users, Route, Palette]
export function DeskHome({
  name,
  count,
  preview = false,
}: {
  name: string
  count: number | null
  preview?: boolean
}) {
  return (
    <div className="home-main">
      <div className="home-welcome">
        <div>
          <h1>Benvenuti in {name}</h1>
          <p>Scegli da dove iniziare.</p>
        </div>
        {!preview && (
          <Link
            className="rounded-[10px] border bg-white px-3.5 py-2 text-xs text-slate-600"
            href="/dashboard/itinerari"
          >
            <MapPinned size={15} className="inline" /> Itinerari ·{' '}
            <strong>
              {count === null ? 'Verifica viaggi' : count === 1 ? '1 viaggio' : count + ' viaggi'}
            </strong>
          </Link>
        )}
      </div>
      <div className="home-grid">
        {modules.map(([path, badge, title, copy], i) => {
          const Icon = icons[i]
          return (
            <Link
              className="hero-tile"
              key={path}
              href={
                preview && path === 'catalogo' ? '/anteprima/matis?modulo=catalogo' : '/dashboard/' + path
              }
            >
              <div className="hero-tile-bg" style={{ backgroundImage: 'url("' + photos[i] + '")' }} />
              <div className="hero-tile-overlay" />
              <span className="tile-arrow" aria-hidden>
                <ArrowUpRight size={20} />
              </span>
              <div className="hero-tile-content">
                <span className="tile-badge">
                  <Icon size={15} />
                  {badge}
                </span>
                <h2>{title}</h2>
                <p>{copy}</p>
              </div>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
