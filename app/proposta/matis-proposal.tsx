'use client'

import { proposalPhotos } from '@/lib/proposal-photos'
import { useState, type ReactNode } from 'react'
import { CalendarDays, Check, ChevronDown, MessageCircle, Minus, UsersRound } from 'lucide-react'
import { MatisMark } from '@/components/dashboard/matis-mark'
import { euros } from '@/lib/catalog'
import { itDate } from '@/lib/desk'
import type { Proposal } from './card'
import { itinerary } from './itinerary'
import './proposal.css'

export function MatisProposal({ data, photo, contact, preview, children }: {
  data: Proposal
  photo?: string
  contact?: string
  preview: boolean
  children?: ReactNode
}) {
  const photos = proposalPhotos(data.title, photo)
  const [picked, pick] = useState('')
  const cover = photos.find(p => p.url === picked) ?? photos[0]
  const sections = itinerary(data.program)
  const services = [data.included, data.excluded].map(value =>
    (value || '').split('\n').map(line => line.trim()).filter(Boolean))
  const people = data.people === 1 ? '1 persona' : data.people + ' persone'
  return (
    <article className="mt-proposal" data-preview={preview}>
      <header>
        <MatisMark />
        {contact && <a aria-disabled={preview} href={preview ? undefined : contact} rel="noreferrer">
          <MessageCircle size={17} /> Contattaci
        </a>}
      </header>
      <div className="mt-cover">
        {cover && <img key={cover.url} src={cover.url} alt={cover.label} referrerPolicy="no-referrer"
          onError={e => { e.currentTarget.hidden = true }} />}
        <div>
          <span>La tua proposta di viaggio</span>
          <h1>{data.title}</h1>
        </div>
      </div>
      {photos.length > 1 && <div className="mt-gallery">
        {photos.map(p => <button key={p.url} type="button" aria-label={p.label} title={p.credit}
          aria-pressed={p.url === cover?.url} onClick={() => pick(p.url)}>
          <img src={p.url.replace('w=1600', 'w=320')} alt="" referrerPolicy="no-referrer" />
        </button>)}
      </div>}
      <div className="mt-facts">
        <span><UsersRound />{people}</span>
        <span><CalendarDays />Valida fino al {itDate(data.expires)}</span>
        {(!preview || data.amount > 0) && <div>Totale viaggio <strong>{euros(data.amount)}</strong></div>}
      </div>
      <div className="mt-content">
        <div>
          <section className="mt-program">
            <h2>Il programma</h2>
            {sections.map(({ title, text }, i) => title && text ? (
              <details key={i} open={i === 0 || (i === 1 && !sections[0].title)}>
                <summary>{title}<ChevronDown size={18} /></summary>
                <p>{text}</p>
              </details>
            ) : title ? <h3 key={i}>{title}</h3> : <p key={i}>{text}</p>)}
          </section>
          {services.some(lines => lines.length) && <section className="mt-services">
            <h2>La quota di viaggio</h2>
            {services.map((lines, index) => lines.length > 0 && (
              <div key={index}>
                <h3>{index ? 'Esclusioni e supplementi' : 'Servizi inclusi'}</h3>
                <ul>{lines.map((line, i) => (
                  <li key={i}>{index ? <Minus /> : <Check />}{line}</li>
                ))}</ul>
              </div>
            ))}
          </section>}
        </div>
        {!preview && children && <aside>{children}</aside>}
      </div>
      {cover?.credit && <small className="mt-credit">Foto · {cover.credit}</small>}
    </article>
  )
}
