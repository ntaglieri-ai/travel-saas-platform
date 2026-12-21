'use client'
import { useActionState } from 'react'
import { newAgency } from './switch'
export function CreateAgency() {
  const [error, action, pending] = useActionState(newAgency, '')
  return (
    <form action={action} className="grid gap-5 rounded-3xl border bg-card p-6">
      <h2 className="font-serif text-3xl">Nuova agenzia</h2>
      <label className="text-sm">
        Nome agenzia
        <input
          name="name"
          required
          minLength={2}
          maxLength={80}
          className="mt-2 block w-full rounded-xl border bg-background p-3 text-base"
        />
      </label>
      <p className="text-sm text-muted-foreground">
        Se è l’unica agenzia, il marchio sarà visibile anche sul portale pubblico. Nessun invito verrà inviato.
      </p>
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
      <button
        disabled={pending}
        className="cursor-pointer rounded-full bg-primary p-3 text-sm text-primary-foreground disabled:opacity-50"
      >
        {pending ? 'Creazione…' : 'Crea e personalizza'}
      </button>
    </form>
  )
}
