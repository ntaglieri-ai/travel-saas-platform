import Link from 'next/link'
import { staffContext } from '@/lib/staff'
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
    '✨ Pacchetti pronti',
    'Catalogo Promozioni',
    'Prepara pacchetti e offerte stagionali da condividere su WhatsApp o nella Web-App.',
  ],
  [
    'clienti',
    '👥 Gestione & B2B',
    'CRM Clienti & Portali',
    'Rubrica viaggiatori, scadenze passaporti, pagamenti e accesso ai portali professionali.',
  ],
  [
    'itinerari',
    '🗺️ Tailor-Made & App',
    'Editor Itinerario',
    'Organizza il viaggio giorno per giorno con voli, hotel, voucher e anteprima mobile.',
  ],
  [
    'branding',
    '🏢 Brand & Canali',
    'Impostazioni Agenzia',
    'Personalizza logo, colori, assistenza e canali social mostrati ai viaggiatori.',
  ],
]
export default async function Dashboard() {
  const staff = await staffContext()
  if (!staff) return null
  const { count, error } = await staff.db
    .from('trips')
    .select('id', { head: true, count: 'exact' })
    .eq('agency_id', staff.agency.id)
  return (
    <div className="home-main">
      <div className="home-welcome">
        <div>
          <h1>Benvenuti in {staff.agency.name}</h1>
          <p>
            Seleziona un’area operativa per gestire proposte di viaggio, clienti, pacchetti promozionali o
            impostazioni.
          </p>
        </div>
        <Link
          className="rounded-[10px] border bg-white px-3.5 py-2 text-xs text-slate-600"
          href="/dashboard/itinerari"
        >
          📱 Web-App Clienti ·{' '}
          <strong>{error ? 'Verifica viaggi' : count === 1 ? '1 viaggio' : count + ' viaggi'}</strong>
        </Link>
      </div>
      <div className="home-grid">
        {modules.map(([path, badge, title, copy], i) => (
          <Link className="hero-tile" key={path} href={'/dashboard/' + path}>
            <div className="hero-tile-bg" style={{ backgroundImage: 'url("' + photos[i] + '")' }} />
            <div className="hero-tile-overlay" />
            <span className="tile-arrow" aria-hidden>
              {i === 3 ? '⚙️' : '↗'}
            </span>
            <div className="hero-tile-content">
              <span className="tile-badge">{badge}</span>
              <h2>{title}</h2>
              <p>{copy}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
