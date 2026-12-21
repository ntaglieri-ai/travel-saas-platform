import Link from 'next/link'
import { ArrowUpRight, Tags, Users, MapPinned, Palette } from 'lucide-react'
import { staffContext } from '@/lib/staff'
const modules = [
  ['catalogo', 'Catalogo promozioni', 'Prepara le offerte, imposta quote e posti e controlla le scadenze.', Tags],
  ['clienti', 'CRM clienti e portali', 'Segui le richieste dal preventivo al viaggio confermato.', Users],
  ['itinerari', 'Editor itinerari', 'Crea un portale, organizza le tappe e condividi voucher e QR.', MapPinned],
  ['branding', 'Impostazioni agenzia', 'Personalizza logo, colori e assistenza per chi viaggia.', Palette],
] as const
export default async function Home() {
  const staff = await staffContext()
  if (!staff) return null
  return (
    <>
      <p className="text-xs uppercase tracking-[.24em] text-accent">Area agenzia</p>
      <h1 className="my-6 font-serif text-5xl sm:text-6xl">{staff.agency.name}</h1>
      <div className="grid gap-5 md:grid-cols-2">
        {modules.map(([path, title, copy, Icon], i) => (
          <Link
            key={path}
            href={'/dashboard/' + path}
            className="group rounded-3xl border bg-card p-7 transition hover:border-accent focus-visible:ring"
          >
            <div className="flex items-center justify-between text-accent">
              <Icon />
              <span className="text-xs tracking-widest">0{i + 1}</span>
            </div>
            <h2 className="mt-10 flex items-center justify-between gap-2 font-serif text-3xl">
              {title}
              <ArrowUpRight className="shrink-0 transition group-hover:translate-x-1" />
            </h2>
            <p className="mt-3 max-w-sm text-sm leading-6 text-muted-foreground">{copy}</p>
          </Link>
        ))}
      </div>
    </>
  )
}
