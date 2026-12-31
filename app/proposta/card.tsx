import type { ReactNode } from 'react'
import { isMatis } from '@/lib/matis'
import { MatisProposal } from './matis-proposal'
import { proposalPhotos } from '@/lib/proposal-photos'
import { euros } from '@/lib/catalog'
import { normalizeHex } from '@/lib/agency'
import { itDate, secureUrl, waLink } from '@/lib/desk'
import { CalendarDays, UsersRound, Check, Minus } from 'lucide-react'
export type Brand = {
  name: string
  color?: string
  logo?: string | null
  whatsapp?: string
  email?: string
  website?: string
}
export type Proposal = {
  confirmation?: boolean
  brand: Brand
  title: string
  program: string
  included: string
  excluded: string
  photo: string
  amount: number
  people: number
  expires: string
}
export function ProposalCard({
  data: p,
  preview = false,
  mode = 1,
  departure = '',
  children,
}: {
  data: Proposal
  preview?: boolean
  mode?: number
  departure?: string
  children?: ReactNode
}) {
  const b = p.brand
  const color = normalizeHex(b.color) || '#103750'
  const photo = secureUrl(p.photo) || (isMatis(b.name) ? proposalPhotos(p.title)[0]?.url : undefined),
    logo = secureUrl(b.logo ?? '')
  const message = 'Vorrei maggiori informazioni sulla proposta ' + p.title
  const contact =
    waLink(b.whatsapp || '', message) ||
    (b.email && /^[^\s@?]+@[^\s@?]+$/.test(b.email)
      ? 'mailto:' + b.email + '?subject=' + encodeURIComponent(message)
      : secureUrl(b.website))
  if (mode === 1 && p.confirmation && isMatis(b.name)) {
    return <MatisProposal data={p} photo={photo} contact={contact} preview={preview}>{children}</MatisProposal>
  }
  return (
    <>
    <article className="mx-auto w-full max-w-2xl overflow-hidden rounded-3xl bg-white text-left text-slate-800 shadow-xl wrap-anywhere">
      <div className="flex items-center justify-between gap-3 px-6 py-5">
        {logo ? (
          <img
            src={logo}
            alt={b.name}
            referrerPolicy="no-referrer"
            className="max-h-12 max-w-[48%] object-contain"
          />
        ) : (
          <strong style={{ color }}>{b.name}</strong>
        )}
        <span className="text-xs text-slate-500">
          {['Offerta', 'Proposta di viaggio', 'Viaggio digitale'][mode]}
        </span>
      </div>
      <div
        className="relative flex min-h-60 items-end overflow-hidden p-6 text-white"
        style={{ backgroundColor: color }}
      >
        {photo && (
          <img
            src={photo}
            alt=""
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 to-transparent" />
        <h1
          className="relative text-4xl leading-tight"
          style={{ fontFamily: 'var(--font-instrument),serif', color: 'white' }}
        >
          {p.title}
        </h1>
      </div>
      <div className="grid gap-6 p-6">
        <div className="flex flex-wrap justify-between gap-2 text-sm">
          <span className="flex items-center gap-2">
            <UsersRound size={16} />
            {p.people} {p.people === 1 ? 'persona' : 'persone'}
          </span>
          <span className="flex items-center gap-2">
            <CalendarDays size={16} />
            {mode === 2 ? 'Data' : 'Valida fino al'} {itDate(mode === 2 ? departure : p.expires)}
          </span>
        </div>
        <section>
          <h2 className="mb-2 text-xl font-bold">Il programma</h2>
          <p className="whitespace-pre-line text-base leading-7">{p.program}</p>
        </section>
        {[p.included, p.excluded].map((s, i) =>
          s?.trim() ? (
            <section key={i}>
              <h2 className="mb-2 font-bold">{i ? 'Da aggiungere' : 'La quota comprende'}</h2>
              {s
                .split('\n')
                .filter((x) => x.trim())
                .map((line, j) => (
                  <div key={j} className="flex items-start gap-2 py-1 text-sm">
                    {i ? (
                      <Minus size={17} className="shrink-0" />
                    ) : (
                      <Check size={17} className="shrink-0 text-emerald-700" />
                    )}
                    {line}
                  </div>
                ))}
            </section>
          ) : null,
        )}
        {mode !== 2 && (!preview || p.amount > 0) && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-5">
            <span>{mode === 0 ? 'Quota a persona' : 'Totale del viaggio'}</span>
            <strong className="text-2xl">{euros(p.amount)}</strong>
          </div>
        )}
        {contact && (
          <a
            aria-disabled={preview}
            href={preview ? undefined : contact}
            rel="noreferrer"
            className="block rounded-xl py-4 text-center font-semibold text-white"
            style={{ backgroundColor: color, color: 'white' }}
          >
            Contatta {b.name}
          </a>
        )}
        {mode !== 2 && <small className="text-slate-500">Disponibilità da confermare con {b.name}.</small>}
      </div>
    </article>
    {children}
    </>
  )
}
