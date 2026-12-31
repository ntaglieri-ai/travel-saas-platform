'use client'

import { useState } from 'react'
import { ArrowUpRight, Copy, Mail, MessageCircle } from 'lucide-react'
import { waLink } from '@/lib/desk'
import { emailDraft, proposalMessage } from '@/lib/proposal-share'
import './proposal-share.css'

type Props = {
  link: string
  title: string
  agency: string
  confirmation: boolean
  phone?: string | null
  email?: string | null
}

export function ProposalShare({ link, title, agency, confirmation, phone, email }: Props) {
  const [channel, select] = useState<'wa' | 'mail' | null>(null)
  const [number, setNumber] = useState(phone ?? '')
  const [address, setAddress] = useState(email ?? '')
  const [content, setContent] = useState(() => proposalMessage(title, confirmation, agency))
  const [notice, setNotice] = useState('')
  const mail = channel === 'mail'
  const text = content.message.trim() + '\n\n' + link
  const whatsApp = waLink(number, text)
  const href = mail ? emailDraft(address, content.subject, text) : whatsApp
  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value)
      setNotice(value === link ? 'Link copiato.' : 'Messaggio e link copiati.')
    } catch {
      setNotice('Copia non disponibile. Seleziona il testo e copialo manualmente.')
    }
  }

  return (
    <section className="proposal-send" aria-label="Condivisione con il cliente">
      <strong>Invia al cliente</strong>
      <div className="send-channels">
        <button type="button" aria-pressed={channel === 'wa'} onClick={() => { select('wa'); setNotice('') }}>
          <MessageCircle /> WhatsApp
        </button>
        <button type="button" aria-pressed={mail} onClick={() => { select('mail'); setNotice('') }}>
          <Mail /> Email
        </button>
      </div>
      {channel && (
        <div className="send-fields" onKeyDown={e => {
          if (e.key === 'Enter' && e.target instanceof HTMLInputElement) e.preventDefault()
        }}>
          {mail ? <>
            <label>Email del destinatario
              <input type="text" inputMode="email" autoComplete="off" placeholder="nome@esempio.it"
                value={address} onChange={e => setAddress(e.target.value)} />
            </label>
            <label>Oggetto
              <input type="text" value={content.subject} maxLength={220}
                onChange={e => setContent({ ...content, subject: e.target.value })} />
            </label>
          </> : (
            <label>Numero WhatsApp
              <input type="tel" autoComplete="off" placeholder="+39 333 1234567"
                value={number} onChange={e => setNumber(e.target.value)} />
            </label>
          )}
          <label>Messaggio
            <textarea rows={6} maxLength={900} value={content.message}
              onChange={e => { setContent({ ...content, message: e.target.value }); setNotice('') }} />
          </label>
          <small>Il link privato viene aggiunto in fondo. Il recapito vale solo per questo invio.</small>
          {href && content.message.trim() ? (
            <>
              <a className="send-open" href={href} target={mail ? undefined : '_blank'} rel="noreferrer">
                {mail ? 'Apri la posta' : 'Apri WhatsApp'} <ArrowUpRight />
              </a>
              {!mail && <a className="send-web" target="_blank" rel="noreferrer"
                href={waLink(number, text, true)}>
                Usa WhatsApp Web
              </a>}
              <small>Controlla il destinatario e premi Invia {mail ? 'nel programma di posta' : 'in WhatsApp'}.</small>
            </>
          ) : <small role="status">{!content.message.trim() ? 'Scrivi un messaggio.' : mail
            ? 'Inserisci un indirizzo email valido e un oggetto.'
            : 'Inserisci il numero con prefisso internazionale. Per i cellulari italiani basta il numero.'}</small>}
          <button type="button" className="send-copy" onClick={() => copy(text)}>Copia messaggio e link</button>
        </div>
      )}
      <div className="send-link">
        <input readOnly aria-label="Link per il cliente" value={link} onFocus={e => e.target.select()} />
        <button type="button" onClick={() => copy(link)}><Copy />Copia link</button>
        <a href={link} target="_blank" rel="noreferrer">Apri</a>
      </div>
      {notice && <small role="status">{notice}</small>}
    </section>
  )
}
