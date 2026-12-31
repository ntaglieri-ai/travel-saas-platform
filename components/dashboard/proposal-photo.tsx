'use client'
import { photoOptions, proposalPhotos } from '@/lib/proposal-photos'

export function ProposalPhoto({title, value, onChange}: {
  title: string; value: string; onChange: (url: string) => void
}) {
  const options = photoOptions(title)
  const selected = proposalPhotos(title, value)[0]
  const custom = !!value && !options.some(p => p.url === value)
  return (
    <div className="proposal-photo">
      <strong>Foto di copertina</strong>
      <div>
        {options.map(p => (
          <button type="button" key={p.url} title={p.credit} aria-pressed={p.url === selected?.url}
            onClick={() => onChange(p.url === value ? '' : p.url)}>
            <img src={p.url.replace('w=1600','w=240')} alt="" loading="lazy" referrerPolicy="no-referrer" />
            <span>{p.label}</span>
          </button>
        ))}
      </div>
      <details open={custom || undefined}>
        <summary>Usa un’altra foto</summary>
        <input aria-label="Indirizzo della foto" type="url" pattern="https://.+" maxLength={1800}
          placeholder="https://…" value={custom ? value : ''} onChange={e => onChange(e.target.value)} />
      </details>
    </div>
  )
}
