'use client'
import { useEffect, useState } from 'react'
import { readProposal } from './actions'
import { ProposalCard, type Proposal } from './card'
export function Viewer() {
  const [data, setData] = useState<Proposal | null>(null)
  const [status, setStatus] = useState('Apertura della proposta…')
  useEffect(() => {
    let seq = 0
    async function refresh() {
      const n = ++seq
      setData(null)
      setStatus('Apertura della proposta…')
      if (document.hidden) return
      try {
        const p = await readProposal(location.hash.slice(1))
        if (n !== seq) return
        if (p) setData(p)
        else setStatus('Proposta scaduta o non disponibile. Richiedi un nuovo link alla tua agenzia.')
      } catch {
        if (n === seq) setStatus('Connessione non disponibile. Ricarica la pagina per riprovare.')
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
  }, [])
  return data ? (
    <ProposalCard data={data} />
  ) : (
    <p role="status" className="mx-auto max-w-md rounded-xl bg-white p-6">
      {status}
    </p>
  )
}
