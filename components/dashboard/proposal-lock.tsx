import { Lock, LockOpen } from 'lucide-react'

export function ProposalLock({ locked, busy, toggle }: {
  locked: boolean; busy: boolean; toggle: () => void
}) {
  const label = locked ? 'Abilita modifiche manuali' : 'Blocca modifiche'
  return <button type="button" disabled={busy} title={label} aria-label={label} onClick={toggle}
    className={'inline-flex min-h-10 min-w-10 items-center justify-center rounded-full ' +
      (locked ? 'bg-slate-100 text-sky-950 hover:bg-sky-100' : 'bg-sky-950 text-white')}>
    {locked ? <Lock size={18} /> : <LockOpen size={18} />}
  </button>
}
