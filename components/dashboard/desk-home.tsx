'use client'
import { useRef, useState, useEffect } from 'react'
import { ArrowRight, ChevronRight, Users, Search, BookOpen, Upload, Clipboard, Plus, X, CalendarDays, MessageSquare, MapPinned } from 'lucide-react'
import { ProposalLock } from './proposal-lock'
import { prepareProposal, confirmSharing, validPrice, hasContact } from '@/lib/proposal-fields'
import { ProposalShare } from './proposal-share'
import { ClientForm } from './client-form'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ProposalCard, type Brand } from '@/app/proposta/card'
import { ProposalPhoto } from './proposal-photo'
import { createProposal } from '@/app/proposta/actions'
import { itDate } from '@/lib/desk'

type Props = {
  agency: string
  brand: Brand
  clients: { id: string; name: string; phone?: string | null; email?: string | null }[]
  trips: { id: string; destination: string; client_name: string; date: string }[]
  replies: number
  unavailable: boolean
}
const empty = { title: '', program: '', expires: '', photo: '', included: '', excluded: '' }
const paths = [
  { title: 'Proposta di viaggio', description: 'Invia programma e costi. Il cliente può accettare la proposta o chiedere modifiche.' },
  { title: 'Programma di viaggio', description: 'Condividi itinerario e servizi inclusi, senza richiedere una conferma.' },
]
export function DeskHome({ agency, brand, clients, trips, replies, unavailable }: Props) {
  const router = useRouter()
  const dialog = useRef<HTMLDialogElement>(null)
  const files = useRef<(HTMLInputElement | null)[]>([])
  const program = useRef<HTMLTextAreaElement>(null)
  const [draft, set] = useState(empty)
  const [approval, setApproval] = useState(false)
  const [locked, lock] = useState(true)
  const [busy, wait] = useState(false)
  const [over, hover] = useState(-1)
  const [message, tell] = useState('')
  const [people, setPeople] = useState('2')
  const [amount, setAmount] = useState('')
  const [person, setPerson] = useState({ name: '', phone: '', email: '', id: '' })
  const ids = useRef({ client: '', request: '' })
  const [contact, setContact] = useState<{phone?: string; email?: string}>({})
  const [link, share] = useState('')
  const [source, show] = useState<{ url: string; pdf: boolean } | null>(null)
  useEffect(() => () => { if (source) URL.revokeObjectURL(source.url) }, [source])
  useEffect(() => {
    const refresh = () => router.refresh()
    window.addEventListener('focus', refresh)
    return () => window.removeEventListener('focus', refresh)
  }, [router])
  const matches = !person.id && person.name.trim() ? clients.filter(c =>
    [c.name,c.email,c.phone].some(v => v?.toLowerCase().includes(person.name.trim().toLowerCase()))).slice(0,5) : []
  const price = /^[0-9]{1,8}([.,][0-9]{1,2})?$/.test(amount.trim()) ? Number(amount.trim().replace(',', '.')) : 0
  const { body, missing } = prepareProposal({ ...draft, brand, confirmation: approval, amount: price, people: Number(people) })
  function change(values: Partial<typeof empty>) {
    set({ ...draft, ...values })
    tell('')
    share('')
  }
  function open(approval: boolean, paste = false, title = '') {
    lock(!paste)
    setApproval(approval)
    set({ ...empty, title, expires: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10) })
    ids.current = { client: crypto.randomUUID(), request: crypto.randomUUID() }
    setPerson({ name: '', phone: '', email: '', id: '' })
    setAmount('')
    setPeople('2')
    share('')
    tell('')
    show(null)
    dialog.current?.showModal()
    if (paste) requestAnimationFrame(() => program.current?.focus())
  }
  async function ingest(approval: boolean, f?: File) {
    if (!f) return
    open(approval, false, f.name.replace(/\.[^.]+$/, '').slice(0, 120))
    if (f.size > 10000000) return tell('File troppo grande. Usa un documento fino a 10 MB.')
    if (/\.(txt|md)$/i.test(f.name)) {
      if (f.size > 500000) return tell('Testo troppo lungo. Incolla solo il programma.')
      wait(true)
      try {
        const text = await f.text()
        set((d) => ({ ...d, program: text }))
        tell('')
      } catch {
        tell('Lettura non riuscita. Incolla il testo.')
      } finally {
        wait(false)
      }
    } else if (['application/pdf', 'image/png', 'image/jpeg', 'image/webp'].includes(f.type)) {
      show({ url: URL.createObjectURL(f), pdf: f.type === 'application/pdf' })
      tell('Documento aperto sul dispositivo. Copia nel programma le informazioni da mostrare al cliente.')
    } else tell('Formato non supportato. Da Word copia il testo e incollalo nel programma.')
  }

  async function commit() {
    if (busy || link) return
    if (!validPrice(price)) return tell('Inserisci un totale maggiore di zero.')
    if (!person.name.trim() || !hasContact(person)) return tell('Indica il destinatario e almeno un recapito valido.')
    if (!confirmSharing(missing)) return
    wait(true)
    try {
      const result = await createProposal(agency, ids.current.request, {
        ...person, id: person.id || ids.current.client, existing: !!person.id,
      }, body)
      if (!result.token) return tell(result.error || 'Impossibile salvare la proposta.')
      setContact(result.client)
      share(location.origin + '/proposta#' + result.token)
      dialog.current?.scrollTo({top: 0})
      router.refresh()
      tell('')
    } catch {
      tell('Operazione non riuscita. Controlla la connessione.')
    } finally { wait(false) }
  }
  return (
    <div className="studio matis-home">
      <h1 className="sr-only">Area di lavoro</h1>
      {paths.map(({ title, description }, i) => (
        <section key={title} aria-label={title}
          className={'landing ' + (i ? 'light ' : '') + (over === i ? 'drag' : '')}
          onDragOver={e => { e.preventDefault(); hover(i) }}
          onDragLeave={() => hover(-1)}
          onDrop={e => { e.preventDefault(); hover(-1); ingest(i === 0, e.dataTransfer.files[0]) }}>
          <h2>{title}</h2>
          <p>{description}</p>
          <div className="tools">
            <button className="solid" onClick={() => open(i === 0)}>
              <Plus />{i === 0 ? 'Crea proposta' : 'Crea programma'}
            </button>
            <button className="paper" onClick={() => files.current[i]?.click()}><Upload />Carica file</button>
            <button className="paper" onClick={() => open(i === 0, true)}><Clipboard />Incolla testo</button>
          </div>
          <input hidden ref={el => { files.current[i] = el }} type="file" accept=".txt,.md,.png,.jpg,.jpeg,.webp,.pdf"
            onChange={e => { ingest(i === 0, e.target.files?.[0]); e.target.value = '' }} />
          {i === 0
            ? <Link href="/dashboard/proposte">Apri CRM proposte <ArrowRight /></Link>
            : <Link href="/dashboard/itinerari?nuovo=1">Crea l’app di viaggio <ArrowRight /></Link>}
        </section>
      ))}
      <div className="desk-priorities">
        <section>
          <div className="panel-title">
            <h2><Users />CRM clienti</h2>
            <ClientForm agency={agency} />
          </div>
          {!!replies && <Link className="response-count" href="/dashboard/proposte?risposte=1">
            <MessageSquare />Risposte da gestire ({replies})<ChevronRight />
          </Link>}
          <form action="/dashboard/clienti" className="home-search">
            <input id="find-client" type="search" name="q" placeholder="Cerca per nome, email o telefono" aria-label="Cerca cliente" />
            <button aria-label="Cerca nel CRM"><Search /></button>
          </form>
          <nav className="crm-shortcuts" aria-label="Pratiche per stato">
            <Link href="/dashboard/clienti?stato=Richiesta">Richieste</Link>
            <Link href="/dashboard/clienti?stato=Preventivo">Preventivi</Link>
            <Link href="/dashboard/clienti?stato=Confermata">Confermate</Link>
          </nav>
          <Link className="panel-footer" href="/dashboard/clienti">Tutti i clienti <ArrowRight /></Link>
        </section>
        <section>
          <div className="panel-title">
            <h2><BookOpen />Diario dei viaggi</h2>
          </div>
          <div className="journal">
            {trips.map(t => (
              <Link key={t.id} href={'/dashboard/itinerari/' + t.id}>
                <span><strong>{t.destination}</strong><small>{t.client_name}</small></span>
                <small><CalendarDays />{t.date ? itDate(t.date) : 'Data da definire'}</small>
                <ChevronRight />
              </Link>
            ))}
            {!trips.length && !unavailable && <div className="journal-empty">
              <MapPinned />
              <span><strong>Nessun viaggio organizzato</strong><small>Qui troverai gli ultimi viaggi creati per i clienti.</small></span>
            </div>}
            {unavailable && <p role="alert">Alcuni dati non sono disponibili. Ricarica la pagina.</p>}
          </div>
          <Link className="panel-footer" href="/dashboard/itinerari">Tutti i viaggi <ArrowRight /></Link>
        </section>
      </div>
      <dialog className="travel-composer" ref={dialog} onClose={() => show(null)} aria-labelledby="share-title"
        onCancel={e => { if (busy) e.preventDefault() }}>
        <div className="flex items-center justify-between">
          <h2 id="share-title">{paths[approval ? 0 : 1].title}</h2>
          <div className="flex items-center gap-2">
            {!link && <ProposalLock locked={locked} busy={busy} toggle={() => lock(!locked)} />}
            <button disabled={busy} aria-label="Chiudi" onClick={() => dialog.current?.close()}><X /></button>
          </div>
        </div>
        {source && (source.pdf
          ? <iframe title="Documento originale" src={source.url} className="w-full h-72" />
          : <img className="max-h-64 mx-auto" src={source.url} alt="Documento originale" />)}
        <div className="compose">
          <form noValidate onSubmit={e => { e.preventDefault(); if (!link) commit() }}>
            {link ? (
              <ProposalShare key={link} link={link} title={body.title} agency={brand.name}
                confirmation={approval} phone={contact.phone} email={contact.email} />
            ) : <>
              <fieldset disabled={busy || locked}>
                <label className="mt-4 block">Titolo
                  <input maxLength={150} value={draft.title} onChange={e => change({title:e.target.value})} />
                </label>
                <label>Programma
                  {approval && <small className="block">Inizia ogni giornata con “Giorno 1”, “Giorno 2” e così via per creare sezioni espandibili.</small>}
                  <textarea rows={5} maxLength={6000} ref={program} value={draft.program}
                    onChange={e => change({program:e.target.value})} />
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label>Partecipanti
                    <input type="number" min="1" max="999" value={people} onChange={e => setPeople(e.target.value)} />
                  </label>
                  <label>Totale viaggio (€)
                    <input required inputMode="decimal" pattern="[0-9]{1,8}([.,][0-9]{1,2})?" placeholder="Importo"
                      value={amount} onChange={e => setAmount(e.target.value)} />
                  </label>
                </div>
                <ProposalPhoto title={draft.title} value={draft.photo} onChange={photo => change({photo})} />
                <details className="proposal-extra">
                  <summary>Servizi inclusi ed esclusioni · facoltativo</summary>
                  <label>Servizi inclusi
                    <textarea rows={2} maxLength={6000} value={draft.included} onChange={e => change({included:e.target.value})} />
                  </label>
                  <label>Esclusioni e supplementi
                    <textarea rows={2} maxLength={6000} value={draft.excluded} onChange={e => change({excluded:e.target.value})} />
                  </label>
                </details>
                <label>Valida fino al
                  <input type="date" value={draft.expires} onChange={e => change({expires:e.target.value})} />
                </label>
              </fieldset>
              <fieldset disabled={busy} className="proposal-person">
                <label>Destinatario
                  <input required maxLength={80} autoComplete="off" placeholder="Cerca nel CRM o scrivi il nome del cliente"
                    value={person.name} onChange={e => setPerson({name:e.target.value,id:'',email:'',phone:''})} />
                </label>
                {matches.map(c => <button key={c.id} type="button" onClick={() =>
                  setPerson({id:c.id,name:c.name,email:c.email ?? '',phone:c.phone ?? ''})}>
                  {c.name} · {c.email || c.phone}
                </button>)}
                {person.id ? <small>{[person.phone,person.email].filter(Boolean).join(' · ')}</small> : <>
                  <small>Per un nuovo cliente basta un recapito.</small>
                  <input aria-label="Telefono" placeholder="Telefono" type="tel" maxLength={40} value={person.phone}
                    onChange={e => setPerson({...person,phone:e.target.value})} />
                  <input aria-label="Email" placeholder="Email" type="email" maxLength={254} value={person.email}
                    onChange={e => setPerson({...person,email:e.target.value})} />
                </>}
              </fieldset>
              {!validPrice(price) && <p role="status" className="text-sm font-medium text-red-800">
                {locked ? 'Sblocca le modifiche con il lucchetto in alto per inserire il totale.' : 'Inserisci un totale maggiore di zero, con al massimo due decimali.'}
              </p>}
              <button className="solid proposal-submit" disabled={busy || !validPrice(price)} type="submit">
                {busy ? 'Salvataggio…' : approval ? 'Condividi proposta' : 'Condividi programma'} <ArrowRight />
              </button>
            </>}
            <p role="status">{message}</p>
          </form>
          <div className="screen">
            <small>ANTEPRIMA CLIENTE</small>
            <ProposalCard preview data={body} />
          </div>
        </div>
      </dialog>
    </div>
  )
}
