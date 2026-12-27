'use client'

import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { usePathname } from 'next/navigation'
import { recoveryPath, matisRecoveryPath } from '@/lib/recovery'
import { recoveryClient } from './client'

export default function RequestRecovery() {
  const destination = usePathname() === '/matis/recupero' ? matisRecoveryPath : recoveryPath
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState('')
  const [error, setError] = useState('')
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (busy) return
    const email = String(new FormData(e.currentTarget).get('email') ?? '')
      .trim()
      .toLowerCase()
    setBusy(true)
    setError('')
    try {
      const { error } = await recoveryClient().resetPasswordForEmail(email, {
        redirectTo: window.location.origin + destination,
      })
      if (error?.status === 429) return setError('Troppi tentativi. Attendi qualche minuto prima di riprovare.')
      if (error) throw error
      setSent(email)
    } catch {
      setError('Invio non riuscito. Riprova tra qualche minuto o contatta l’amministratore.')
    } finally {
      setBusy(false)
    }
  }
  if (sent)
    return (
      <>
        <h1 className="font-serif text-5xl">Controlla la posta</h1>
        <p role="status">
          Se l’indirizzo <strong className="break-all">{sent}</strong> è registrato, riceverai un link per impostare
          la nuova password.
        </p>
        <p className="text-sm text-muted-foreground">
          Controlla anche lo spam. Apri il link più recente e non condividerlo.
        </p>
        <button className="self-start underline" onClick={() => setSent('')}>
          Usa un altro indirizzo
        </button>
      </>
    )
  return (
    <>
      <h1 className="font-serif text-5xl">Recupera la password</h1>
      <p className="text-sm text-muted-foreground">
        Inserisci l’email del tuo account. Ti invieremo un link per scegliere una nuova password.
      </p>
      <form onSubmit={submit} className="mt-3 grid gap-5 rounded-3xl border bg-card p-6">
        <label className="text-sm font-medium">
          Email
          <Input
            className="mt-2 h-11 rounded-xl bg-background"
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={254}
          />
        </label>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <Button type="submit" className="h-12 rounded-full" disabled={busy}>
          {busy ? 'Invio in corso…' : 'Invia link di recupero'}
        </Button>
      </form>
    </>
  )
}
