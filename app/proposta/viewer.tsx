'use client'
import { useEffect, useState } from 'react'
import { readProposal, replyProposal } from './actions'
import { ProposalCard, type Proposal } from './card'
export function Viewer() {
  const [data, setData] = useState<(Proposal & { token: string; reply?: string | null }) | null>(null)
  const [draft, setDraft] = useState({ token: '', message: '' })
  const [retry, setRetry] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [status, setStatus] = useState('Apertura della proposta…')
  useEffect(() => {
    let seq = 0
    async function refresh() {
      const n = ++seq
      setData(null)
      setRetry(false)
      setStatus('Apertura della proposta…')
      if (document.hidden) return
      try {
        const token = location.hash.slice(1)
        const p = await readProposal(token)
        if (n !== seq) return
        if (p) setData({ ...p, token })
        else setStatus('Proposta scaduta o non disponibile. Richiedi un nuovo link alla tua agenzia.')
      } catch {
        if (n === seq) {
          setRetry(true)
          setStatus('Connessione non disponibile.')
        }
      }
    }
    refresh()
    window.addEventListener('hashchange', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      seq++
      window.removeEventListener('hashchange', refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [attempt])
  return data ? (
    <ProposalCard data={data}>
      {data.confirmation && data.reply !== undefined && (
        <Reply key={data.token} token={data.token} initial={data.reply}
          message={draft.token === data.token ? draft.message : ''}
          setMessage={message => setDraft({ token: data.token, message })} />
      )}
    </ProposalCard>
  ) : (
    <p role="status" className="mx-auto max-w-md rounded-xl bg-white p-6">
      {status}
      {retry && <button className="ml-3 underline" onClick={() => setAttempt(n => n + 1)}>Riprova</button>}
    </p>
  )
}

function Reply({ token, initial, message, setMessage }: {
  token: string
  initial: string | null
  message: string
  setMessage: (value: string) => void
}) {
  const [sent, setSent] = useState(initial)
  const [choice, setChoice] = useState(message ? 'changes' : '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  return (
    <section className="mt-response mx-auto mt-4 grid max-w-2xl gap-3 rounded-2xl bg-white p-5 text-slate-900">
      {sent ? (
        <p className="mt-receipt" role="status">{sent === 'accepted'
          ? 'Accettazione ricevuta. Attendi la conferma della disponibilità da parte dell’agenzia.'
          : 'Richiesta di modifiche ricevuta. L’agenzia ti ricontatterà.'}</p>
      ) : (
        <>
          <h2 className="text-xl font-semibold">La tua risposta</h2>
          <p className="text-sm">Puoi rispondere una sola volta. La prenotazione richiede la conferma dell’agenzia.</p>
          <div className="mt-options grid gap-2 sm:grid-cols-2">
            {['accepted', 'changes'].map(value => (
              <button key={value} type="button" disabled={busy} aria-pressed={choice === value}
                className="rounded-xl border p-3 font-medium aria-pressed:bg-slate-900 aria-pressed:text-white"
                onClick={() => setChoice(value)}>
                {value === 'accepted' ? 'Accetto la proposta' : 'Chiedo modifiche'}
              </button>
            ))}
          </div>
          {choice === 'changes' && (
            <label>Che cosa vorresti cambiare?
              <textarea className="mt-2 block w-full rounded-lg border p-3" rows={4} maxLength={1200}
                disabled={busy} value={message} onChange={e => setMessage(e.target.value)} />
            </label>
          )}
          {choice && (
            <button type="button" className="rounded-xl bg-emerald-800 p-3 font-semibold text-white disabled:opacity-50"
              disabled={busy || (choice === 'changes' && !message.trim())}
              onClick={async () => {
                if (busy || location.hash.slice(1) !== token) return
                setBusy(true)
                setError('')
                try {
                  if (await replyProposal(token, choice, choice === 'changes' ? message : '')) {
                    setSent(choice)
                    setMessage('')
                  }
                  else setError('Link scaduto, sostituito o già utilizzato. Ricarica la proposta.')
                } catch {
                  setError('Invio non verificato. Ricarica la pagina per controllare la risposta.')
                } finally {
                  setBusy(false)
                }
              }}>
              {busy ? 'Invio…' : choice === 'accepted' ? 'Invia accettazione' : 'Invia richiesta di modifica'}
            </button>
          )}
          {error && <p role="alert">{error}</p>}
        </>
      )}
    </section>
  )
}
