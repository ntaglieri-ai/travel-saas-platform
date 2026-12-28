'use client'
import { useRef, useState, useEffect } from 'react'
import {
  ArrowUpRight,
  Users,
  Search,
  MapPinned,
  Upload,
  Clipboard,
  Plus,
  Megaphone,
  Send,
  Smartphone,
  ChevronRight,
  X,
  Download,
} from 'lucide-react'
import { useRouter } from 'next/navigation'
import { CreateTripDialog } from './create-trip-dialog'
import { ClientForm } from './client-form'
import Link from 'next/link'
import { ProposalCard, type Brand } from '@/app/proposta/card'
import { saveRecord } from '@/app/dashboard/workspace-actions'
import { publish } from '@/app/proposta/actions'
import { type Offer, quote } from '@/lib/catalog'
import { secureUrl, itDate } from '@/lib/desk'

const choices = [
  { title: 'Offerta pubblica', text: 'Una pagina per il sito e i social.', icon: Megaphone },
  { title: 'Proposta personalizzata', text: 'Condividi un preventivo in sola lettura.', icon: Send },
  { title: 'Aggiungi tappa', text: 'Aggiorna un viaggio già creato.', icon: Smartphone },
]
type Props = {
  agency: string
  brand: Brand
  offers: Offer[]
  requests?: { id: string; people: number; subject: string; amount: number | null; offer_id: string | null }[]
  trips?: { id: string; destination: string; client_name: string }[]
  unavailable?: boolean
}
const empty = {
  title: '',
  program: '',
  destination: '',
  date: '',
  expires: '',
  price: '',
  people: 2,
  photo: '',
  mode: 1,
  time: '09:00',
}
type Draft = typeof empty
function fromOffer(o: Offer, mode: number): Draft {
  return {
    ...empty,
    mode,
    title: o.title,
    program: o.description,
    destination: o.destination,
    date: o.departure,
    expires: o.expires,
    photo: o.photo || '',
    price: quote(o.price, mode === 1 ? 2 : 1),
  }
}
export function DeskHome({ agency, brand, offers, requests = [], trips = [], unavailable }: Props) {
  const router = useRouter()
  const [externalOpen, setExternalOpen] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null),
    file = useRef<HTMLInputElement>(null),
    program = useRef<HTMLTextAreaElement>(null)
  const [draft, set] = useState(empty),
    [rows, save] = useState<Draft[]>([]),
    [index, select] = useState(-1)
  const [all, expand] = useState(false),
    [busy, wait] = useState(false),
    [over, hover] = useState(false)
  const [message, tell] = useState(''),
    [target, choose] = useState(''),
    [link, share] = useState('')
  const [source, show] = useState<{ url: string; pdf: boolean } | null>(null)
  useEffect(
    () => () => {
      if (source) URL.revokeObjectURL(source.url)
    },
    [source],
  )
  const { mode } = draft
  const request = requests.find((r) => r.id === target)
  function change(values: Partial<Draft>) {
    set({ ...draft, ...values })
    tell('')
    share('')
  }
  function open(d: Draft, i = -1, paste = false) {
    set(d)
    select(i)
    choose('')
    share('')
    tell('')
    show(null)
    dialog.current?.showModal()
    if (paste) program.current?.focus()
  }
  function convert(m: number) {
    const price =
      mode === 0 && m === 1 && draft.price
        ? quote(Number(draft.price), draft.people)
        : m === 0
          ? ''
          : draft.price
    change({ mode: m, price })
    choose('')
    select(-1)
  }
  function keep() {
    save([draft, ...rows.filter((_, i) => i !== index)])
    dialog.current?.close()
  }
  async function ingest(f?: File) {
    if (!f) return
    open({ ...empty, title: f.name.replace(/\.[^.]+$/, '').slice(0, 120) })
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
    if (!agency || busy) return
    wait(true)
    tell('')
    share('')
    try {
      if (mode === 1) {
        if (!request || request.amount == null) return tell('Seleziona un preventivo con totale.')
        const r = await publish(agency, target, {
          brand,
          title: draft.title,
          program: draft.program,
          expires: draft.expires,
          amount: request.amount,
          people: request.people,
          photo: draft.photo,
          included: '',
          excluded: '',
        })
        if (!r.token)
          return tell('Link non disponibile. Verifica scadenza, pratica e attivazione del servizio proposte.')
        share(location.origin + '/proposta#' + r.token)
        tell('Link creato. Nessun messaggio inviato.')
        return
      }
      const form = new FormData()
      const fields =
        mode === 0
          ? {
              kindOf: 'offers',
              category: 'Su misura',
              destination: draft.destination,
              description: draft.program,
              photo: draft.photo,
              price: draft.price,
              departure: draft.date,
              expires: draft.expires,
              status: 'Bozza',
            }
          : {
              kindOf: 'stops',
              trip: target,
              day: draft.date,
              at_time: draft.time,
              kind: 'Attività',
              details: draft.program,
            }
      for (const [k, v] of Object.entries({ ...fields, agency, title: draft.title })) form.set(k, v)
      const error = await saveRecord(form)
      if (error) return tell(error)
      tell(mode === 0 ? 'Bozza salvata nel catalogo.' : 'Tappa aggiunta al viaggio.')
      share(mode === 0 ? '/dashboard/catalogo' : '/dashboard/itinerari/' + target)
    } catch {
      tell('Operazione non riuscita. Controlla la connessione.')
    } finally {
      wait(false)
    }
  }
  const list = [...rows, ...offers.map((o) => fromOffer(o, 0))]
  const price = request?.amount ?? Number(draft.price)
  return (
    <div className="studio">
      <h1>Area di lavoro</h1>
      <nav className="travel-paths" aria-label="Conferma del viaggio">
        <Link href="/dashboard/clienti?stato=Preventivo&conferma=1">
          <Send aria-hidden />
          <span>Richiedi conferma digitale
            <small>Condividi programma e costi per ricevere l’accettazione o le modifiche del cliente.</small>
          </span>
          <ChevronRight aria-hidden />
        </Link>
        <button type="button" onClick={() => setExternalOpen(true)}>
          <Smartphone aria-hidden />
          <span>Già confermato nel gestionale
            <small>Crea direttamente l’app di viaggio senza richiedere una risposta al cliente.</small>
          </span>
          <ChevronRight aria-hidden />
        </button>
      </nav>
      <CreateTripDialog open={externalOpen} onOpenChange={setExternalOpen} onCreated={(trip) => {
        setExternalOpen(false)
        router.push('/dashboard/itinerari/' + trip.id)
      }} />
      <section
        className={'landing ' + (over ? 'drag' : '')}
        onDragOver={(e) => {
          e.preventDefault()
          hover(true)
        }}
        onDragLeave={() => hover(false)}
        onDrop={(e) => {
          e.preventDefault()
          hover(false)
          ingest(e.dataTransfer.files[0])
        }}
      >
        <h2>Caricamento file</h2>
        <p>Trascina qui un programma, un preventivo o una conferma di viaggio.</p>
        <div className="tools">
          <button className="solid" onClick={() => file.current?.click()}>
            <Upload />
            Carica file
          </button>
          <button className="paper" onClick={() => open(empty, -1, true)}>
            <Clipboard />
            Incolla testo
          </button>
          <button onClick={() => open(empty)}>
            <Plus />
            Crea da zero
          </button>
        </div>
        <input
          hidden
          ref={file}
          type="file"
          accept=".txt,.md,.png,.jpg,.jpeg,.webp,.pdf"
          onChange={(e) => {
            ingest(e.target.files?.[0])
            e.target.value = ''
          }}
        />
        <small>
          TXT e MD fino a 500 KB per importare il testo · PDF e immagini fino a 10 MB per la consultazione
        </small>
      </section>
      <div className="desk-priorities">
        <section>
          <Link className="desk-destination" href="/dashboard/catalogo">
            <span>
              <MapPinned />
            </span>
            <h2>Soluzioni viaggio</h2>
            <ArrowUpRight />
          </Link>
          <div className="desk-options">
            {choices.map(({ icon: Icon, title, text }, i) => (
              <button type="button" key={title} onClick={() => open({ ...empty, mode: i })}>
                <Icon />
                <span>
                  {title}
                  <small>{text}</small>
                </span>
                <Plus />
              </button>
            ))}
          </div>
          <div className="desk-jumps">
            <Link href="/dashboard/catalogo">Apri catalogo →</Link>
            <Link href="/dashboard/itinerari">Viaggi digitali →</Link>
          </div>
        </section>
        <section>
          <Link className="desk-destination" href="/dashboard/clienti">
            <span>
              <Users />
            </span>
            <h2>CRM clienti</h2>
            <ArrowUpRight />
          </Link>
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
      </div>
      {list.length > 0 && (
        <div className="flex items-center justify-between">
          <h2>Riprendi il lavoro</h2>
          {list.length > 3 && (
            <button onClick={() => expand(!all)}>{all ? 'Mostra meno' : 'Vedi tutti →'}</button>
          )}
        </div>
      )}
      {unavailable && <p>Alcuni contenuti non sono disponibili. Riprova tra poco.</p>}
      <div className="work">
        {list.slice(0, all ? undefined : 3).map((d, i) => (
          <button key={i} onClick={() => open(d, i < rows.length ? i : -1)}>
            <span
              style={{
                backgroundImage: secureUrl(d.photo) ? 'url("' + secureUrl(d.photo) + '")' : undefined,
              }}
            />
            <b>
              {d.title}
              <small>
                {d.destination} {d.date && ' · ' + itDate(d.date)}
              </small>
            </b>
            <small>{choices[d.mode].title}</small>
            <em>{i < rows.length ? 'Bozza temporanea' : 'Usa come modello'}</em>
            <ChevronRight />
          </button>
        ))}
      </div>

      <dialog
        ref={dialog}
        onClose={() => show(null)}
        onCancel={(e) => {
          if (busy) e.preventDefault()
        }}
        aria-label="Prepara il contenuto"
      >
        <div className="flex items-center justify-between">
          <h2>Prepara il contenuto</h2>
          <button disabled={busy} aria-label="Chiudi" onClick={() => dialog.current?.close()}>
            <X />
          </button>
        </div>
        {source &&
          (source.pdf ? (
            <iframe title="Documento originale" src={source.url} className="w-full h-72" />
          ) : (
            <img className="max-h-64 mx-auto" src={source.url} alt="Documento originale" />
          ))}
        <div className="compose">
          <form
            onSubmit={(e) => {
              e.preventDefault()
            }}
          >
            <fieldset disabled={busy}>
              <label>
                Formato
                <select value={mode} onChange={(e) => convert(+e.target.value)}>
                  {choices.map((c, i) => (
                    <option key={i} value={i}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Titolo
                <input
                  required
                  maxLength={120}
                  value={draft.title}
                  onChange={(e) => change({ title: e.target.value })}
                />
              </label>
              <label>
                Programma
                <textarea
                  required
                  ref={program}
                  rows={5}
                  placeholder="Incolla il testo preparato dal tuo gestionale…"
                  value={draft.program}
                  onChange={(e) => change({ program: e.target.value })}
                />
              </label>
              {mode === 0 && (
                <label>
                  Destinazione
                  <input
                    required
                    value={draft.destination}
                    onChange={(e) => change({ destination: e.target.value })}
                  />
                </label>
              )}
              {mode !== 2 && (
                <label>
                  Foto di copertina (URL HTTPS)
                  <input
                    type="url"
                    pattern="https://.+"
                    value={draft.photo}
                    onChange={(e) => change({ photo: e.target.value })}
                  />
                </label>
              )}
              <div className="grid grid-cols-2 gap-3">
                {mode !== 1 && (
                  <label>
                    {mode === 0 ? 'Partenza' : 'Data tappa'}
                    <input
                      required
                      type="date"
                      value={draft.date}
                      onChange={(e) => change({ date: e.target.value })}
                    />
                  </label>
                )}
                {mode === 2 ? (
                  <label>
                    Ora locale
                    <input
                      type="time"
                      required
                      value={draft.time}
                      onChange={(e) => change({ time: e.target.value })}
                    />
                  </label>
                ) : (
                  <label>
                    Valida fino al
                    <input
                      type="date"
                      required
                      value={draft.expires}
                      onChange={(e) => change({ expires: e.target.value })}
                    />
                  </label>
                )}
                {mode !== 2 && (
                  <label>
                    {mode === 0 ? 'Quota a persona' : 'Totale'} (€)
                    <input
                      type="number"
                      min="0"
                      step=".01"
                      required
                      readOnly={!!request}
                      value={request?.amount ?? draft.price}
                      onChange={(e) => change({ price: e.target.value })}
                    />
                  </label>
                )}
                {mode !== 0 && (
                  <label>
                    Partecipanti
                    <input
                      type="number"
                      min="1"
                      required
                      readOnly={!!request}
                      value={request?.people ?? draft.people}
                      onChange={(e) => change({ people: +e.target.value })}
                    />
                  </label>
                )}
              </div>
              <div className="tools">
                <button
                  type="button"
                  className="solid"
                  disabled={!draft.title.trim() || !draft.program.trim()}
                  onClick={keep}
                >
                  Salva nella pagina
                </button>
                {mode < 2 && (
                  <button type="button" className="paper" onClick={() => convert(mode + 1)}>
                    {mode === 0 ? 'Trasforma in proposta' : 'Aggiungi a un viaggio'} →
                  </button>
                )}
              </div>
              <small>La bozza temporanea si perde uscendo dalla pagina.</small>
              {draft.program && (
                <a
                  className="flex items-center gap-2 my-3"
                  href={
                    'data:text/plain;charset=utf-8,' +
                    encodeURIComponent(
                      [
                        draft.title,
                        draft.destination,
                        draft.date,
                        draft.program,
                        mode !== 2 && draft.price ? '€ ' + price : '',
                      ]
                        .filter(Boolean)
                        .join('\n\n'),
                    )
                  }
                  download="programma.txt"
                >
                  <Download size={15} />
                  Scarica testo
                </a>
              )}

              <hr className="my-4" />
              {mode !== 0 && (
                <label>
                  {mode === 1 ? 'Preventivo esistente' : 'Viaggio del cliente'}
                  <select
                    required
                    value={target}
                    onChange={(e) => {
                      choose(e.target.value)
                      tell('')
                      share('')
                    }}
                  >
                    <option value="">Seleziona…</option>
                    {mode === 1
                      ? requests.map((r) => (
                          <option disabled={r.amount == null} key={r.id} value={r.id}>
                            {r.subject} · {r.people} pers. · {r.amount ?? 'Totale mancante'} € ·{' '}
                            {r.id.slice(0, 6)}
                          </option>
                        ))
                      : trips.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.client_name} · {t.destination}
                          </option>
                        ))}
                  </select>
                </label>
              )}
              {mode !== 0 && (
                <small>
                  {mode === 1
                    ? 'Link in sola lettura. Sostituisce anche eventuali richieste di conferma precedenti.'
                    : 'Il titolo e il programma saranno subito visibili come tappa nel viaggio selezionato.'}
                </small>
              )}
              {!link && (
                <button
                  type="button"
                  onClick={(e) => {
                    if (
                      e.currentTarget.form?.reportValidity() &&
                      (mode === 0 ||
                        window.confirm(
                          mode === 1
                            ? 'Creare un link in sola lettura e disattivare il link precedente, anche se richiedeva una conferma?'
                            : 'Pubblicare la tappa nel viaggio selezionato?',
                        ))
                    )
                      commit()
                  }}
                  className="solid mt-3"
                  disabled={mode !== 0 && !target}
                >
                  {
                    ['Salva bozza nel catalogo', 'Crea link alla proposta', 'Pubblica tappa nel viaggio'][
                      mode
                    ]
                  }
                </button>
              )}
              {link &&
                (mode === 1 ? (
                  <input
                    aria-label="Link alla proposta"
                    readOnly
                    value={link}
                    onFocus={(e) => e.target.select()}
                  />
                ) : (
                  <Link href={link}>Apri →</Link>
                ))}
            </fieldset>
            <p role="status">{message}</p>
          </form>
          <div className="screen">
            <small>ANTEPRIMA CLIENTE</small>
            <ProposalCard
              preview
              mode={mode}
              departure={draft.date}
              data={{
                brand,
                title: draft.title || 'Il tuo viaggio',
                photo: draft.photo,
                program: draft.program || 'Qui apparirà il programma.',
                amount: price,
                people: request?.people ?? draft.people,
                expires: draft.expires,
                included: '',
                excluded: '',
              }}
            />
          </div>
        </div>
      </dialog>
    </div>
  )
}
