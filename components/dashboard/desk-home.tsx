'use client'
import { useRef, useState, useEffect } from 'react'
import { ArrowUpRight, Users, Search, BookOpen, Upload, Clipboard, Plus, X } from 'lucide-react'
import { ClientForm } from './client-form'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ProposalCard, type Brand } from '@/app/proposta/card'
import { publish } from '@/app/proposta/actions'
import { itDate } from '@/lib/desk'

type Props = {
  agency: string
  brand: Brand
  requests: { id: string; people: number; subject: string; amount: number | null; client: string }[]
  trips: { id: string; destination: string; client_name: string; date: string }[]
  replies: number
  unavailable: boolean
}
const empty = { title: '', program: '', expires: '', photo: '', included: '', excluded: '' }
const paths = [
  { title: 'Richiedi approvazione', description: 'Invia programma e costi. Il cliente può accettare o chiedere modifiche.' },
  { title: 'Condividi il viaggio', description: 'Condividi il programma in sola lettura, senza richiedere conferma.' },
]
export function DeskHome({ agency, brand, requests, trips, replies, unavailable }: Props) {
  const router = useRouter()
  const dialog = useRef<HTMLDialogElement>(null)
  const files = useRef<(HTMLInputElement | null)[]>([])
  const program = useRef<HTMLTextAreaElement>(null)
  const [draft, set] = useState(empty)
  const [approval, setApproval] = useState(false)
  const [busy, wait] = useState(false)
  const [over, hover] = useState(-1)
  const [message, tell] = useState('')
  const [target, choose] = useState('')
  const [link, share] = useState('')
  const [source, show] = useState<{ url: string; pdf: boolean } | null>(null)
  useEffect(() => () => { if (source) URL.revokeObjectURL(source.url) }, [source])
  useEffect(() => {
    const refresh = () => router.refresh()
    window.addEventListener('focus', refresh)
    return () => window.removeEventListener('focus', refresh)
  }, [router])
  const request = requests.find(r => r.id === target)
  function change(values: Partial<typeof empty>) {
    set({ ...draft, ...values })
    tell('')
    share('')
  }
  function open(approval: boolean, paste = false, title = '') {
    setApproval(approval)
    set({ ...empty, title, expires: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10) })
    choose('')
    share('')
    tell('')
    show(null)
    dialog.current?.showModal()
    if (paste) program.current?.focus()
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
        tell('Testo importato. Controlla eventuali dati riservati.')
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
    if (busy || !request || request.amount == null) return
    if (!window.confirm('Il nuovo link sostituirà quello eventualmente già condiviso. Procedere?')) return
    wait(true)
    try {
      const result = await publish(agency, target, {
        ...draft, brand, confirmation: approval, amount: request.amount, people: request.people,
      })
      if (!result.token) return tell('Link non disponibile. Verifica scadenza, dati e stato della pratica.')
      share(location.origin + '/proposta#' + result.token)
      router.refresh()
      tell('Link creato. Copialo e invialo al cliente.')
    } catch {
      tell('Operazione non riuscita. Controlla la connessione.')
    } finally { wait(false) }
  }
  return (
    <div className="studio">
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
            <button className="solid" onClick={() => files.current[i]?.click()}><Upload />Carica file</button>
            <button className="paper" onClick={() => open(i === 0, true)}><Clipboard />Incolla testo</button>
            <button onClick={() => open(i === 0)}><Plus />Crea da zero</button>
          </div>
          <input hidden ref={el => { files.current[i] = el }} type="file" accept=".txt,.md,.png,.jpg,.jpeg,.webp,.pdf"
            onChange={e => { ingest(i === 0, e.target.files?.[0]); e.target.value = '' }} />
          {i === 0
            ? <Link href="/dashboard/clienti?stato=Preventivo&conferma=1">Apri un preventivo esistente →</Link>
            : <Link href="/dashboard/itinerari?nuovo=1">Crea app di viaggio →</Link>}
        </section>
      ))}
      <div className="desk-priorities">
        <section>
          <Link className="desk-destination" href="/dashboard/clienti">
            <span>
              <Users />
            </span>
            <h2>CRM clienti</h2>
            <ArrowUpRight />
          </Link>
          {!!replies && <Link className="font-semibold text-blue-800" href="/dashboard/clienti?risposte=1">Risposte da gestire · {replies} →</Link>}
          <label className="crm-caption" htmlFor="find-client">
            Cerca cliente
          </label>
          <form action="/dashboard/clienti" className="home-search">
            <input
              id="find-client"
              type="search"
              name="q"
              placeholder="Nome, email o telefono"
              aria-label="Cerca cliente"
            />
            <button className="solid" aria-label="Cerca nel CRM">
              <Search />
            </button>
          </form>
          <nav className="crm-shortcuts" aria-label="Pratiche per stato">
            <Link href="/dashboard/clienti?stato=Richiesta">Richieste</Link>
            <Link href="/dashboard/clienti?stato=Preventivo">Preventivi</Link>
            <Link href="/dashboard/clienti?stato=Confermata">Confermate</Link>
          </nav>
          <div className="desk-jumps">
            <ClientForm agency={agency} />
            <Link href="/dashboard/clienti">Apri CRM →</Link>
          </div>
        </section>
        <section>
          <Link className="desk-destination" href="/dashboard/itinerari">
            <span><BookOpen /></span><h2>Diario viaggi organizzati</h2><ArrowUpRight />
          </Link>
          <div className="journal">
            {trips.map(t => (
              <Link key={t.id} href={'/dashboard/itinerari/' + t.id}>
                <span><strong>{t.destination}</strong><small>{t.client_name}</small></span>
                <small>{t.date ? itDate(t.date) : 'Data da definire'}</small>
              </Link>
            ))}
            {!trips.length && !unavailable && <p>Nessun viaggio organizzato.</p>}
            {unavailable && <p role="alert">Alcuni dati non sono disponibili. Ricarica la pagina.</p>}
          </div>
          <div className="desk-jumps"><Link href="/dashboard/itinerari">Tutti i viaggi →</Link></div>
        </section>
      </div>
      <dialog ref={dialog} onClose={() => show(null)} aria-labelledby="share-title"
        onCancel={e => { if (busy) e.preventDefault() }}>
        <div className="flex items-center justify-between">
          <h2 id="share-title">{paths[approval ? 0 : 1].title}</h2>
          <button disabled={busy} aria-label="Chiudi" onClick={() => dialog.current?.close()}><X /></button>
        </div>
        {source && (source.pdf
          ? <iframe title="Documento originale" src={source.url} className="w-full h-72" />
          : <img className="max-h-64 mx-auto" src={source.url} alt="Documento originale" />)}
        <div className="compose">
          <form onSubmit={e => { e.preventDefault(); if (!link) commit() }}>
            <fieldset disabled={busy}>
              <label>Preventivo del cliente
                <select required value={target} onChange={e => { choose(e.target.value); share(''); tell('') }}>
                  <option value="">Seleziona un preventivo…</option>
                  {requests.map(r => <option disabled={r.amount == null} key={r.id} value={r.id}>
                    {r.client} · {r.subject} · {r.people} pers. · {r.amount == null ? 'Totale mancante' : r.amount + ' €'}
                  </option>)}
                </select>
              </label>
              <Link href="/dashboard/clienti" target="_blank" rel="noreferrer" className="underline">Gestisci i preventivi nel CRM ↗</Link>
              <label className="mt-4 block">Titolo
                <input required maxLength={150} value={draft.title} onChange={e => change({title:e.target.value})} />
              </label>
              <label>Programma
                <textarea required rows={5} maxLength={6000} ref={program} value={draft.program}
                  onChange={e => change({program:e.target.value})} />
              </label>
              <label>Servizi inclusi
                <textarea rows={2} maxLength={6000} value={draft.included} onChange={e => change({included:e.target.value})} />
              </label>
              <label>Esclusioni e supplementi
                <textarea rows={2} maxLength={6000} value={draft.excluded} onChange={e => change({excluded:e.target.value})} />
              </label>
              <label>Foto di copertina (URL HTTPS)
                <input type="url" pattern="https://.+" maxLength={1800} value={draft.photo} onChange={e => change({photo:e.target.value})} />
              </label>
              <label>Valida fino al
                <input type="date" required value={draft.expires} onChange={e => change({expires:e.target.value})} />
              </label>
              <small>{approval ? 'Chi riceve il link può accettare o chiedere modifiche una sola volta.' : 'Chi riceve il link può solo consultare il programma e i costi.'}</small>
              {!link ? <button className="solid mt-3" disabled={!request || busy} type="submit">
                {busy ? 'Creazione…' : approval ? 'Crea link di approvazione' : 'Crea link in sola lettura'}
              </button> : <>
                <input readOnly aria-label="Link per il cliente" value={link} onFocus={e => e.target.select()} />
                <button type="button" className="solid" onClick={async () => {
                  try { await navigator.clipboard.writeText(link); tell('Link copiato.') }
                  catch { tell('Seleziona il link e copialo manualmente.') }
                }}>Copia link</button>
                <a className="ml-4 underline" href={link} target="_blank" rel="noreferrer">Apri</a>
              </>}
            </fieldset>
            <p role="status">{message}</p>
          </form>
          <div className="screen">
            <small>ANTEPRIMA CLIENTE</small>
            <ProposalCard preview data={{...draft, brand, title: draft.title || 'Il tuo viaggio',
              amount: request?.amount ?? 0, people: request?.people ?? 2, confirmation: approval}} />
          </div>
        </div>
      </dialog>
    </div>
  )
}
