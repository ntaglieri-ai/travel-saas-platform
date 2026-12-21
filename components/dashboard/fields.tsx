import type { ReactNode } from 'react'
export function Field({
  name,
  label,
  type = 'text',
  value,
  options,
  optional = false,
  max = 120,
}: {
  name: string
  label: string
  type?: string
  value?: number | string | null
  options?: Array<[string, string]>
  optional?: boolean
  max?: number
}) {
  const props = {
    name,
    required: !optional,
    defaultValue: value ?? '',
    className: 'mt-1 block w-full min-w-0 rounded-xl border bg-background p-2.5 text-base font-normal',
  }
  return (
    <label className="min-w-0 text-sm font-medium">
      {label}
      {optional ? ' (facoltativo)' : ''}
      {options ? (
        <select {...props}>
          <option value="">Seleziona</option>
          {options.map(([id, text]) => (
            <option key={id} value={id}>
              {text}
            </option>
          ))}
        </select>
      ) : type === 'area' ? (
        <textarea {...props} rows={3} maxLength={4000} />
      ) : (
        <input
          {...props}
          type={type}
          maxLength={max}
          min={name === 'people' ? 1 : 0}
          step={type === 'number' && ['amount', 'price'].includes(name) ? '0.01' : undefined}
        />
      )}
    </label>
  )
}
export const choices = (s: string): [string, string][] => s.split('|').map((v) => [v, v])
export const failure = (
  <p role="alert">Dati non disponibili. Verifica la connessione e le migrazioni del gestionale.</p>
)
export function Row({ children }: { children: ReactNode }) {
  return (
    <article className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border bg-card p-5 text-sm wrap-anywhere">
      {children}
    </article>
  )
}
export function Title({ children }: { children: ReactNode }) {
  return <h1 className="font-serif text-5xl">{children}</h1>
}
