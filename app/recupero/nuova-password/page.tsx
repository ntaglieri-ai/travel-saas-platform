'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { usePathname } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { parseRecovery, passwordError } from '@/lib/recovery'
import { recoveryClient } from '../client'

export default function NewPassword() {
  const matis = usePathname().startsWith('/matis/')
  const auth = useRef<ReturnType<typeof recoveryClient> | null>(null)
  const started = useRef(false)
  const [status, setStatus] = useState<'checking' | 'invalid' | 'ready' | 'saved'>('checking')
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    if (started.current) return
    started.current = true
    const tokens = parseRecovery(window.location.hash)
    window.history.replaceState(window.history.state, '', window.location.pathname)
    if (!tokens) {
      setStatus('invalid')
      return
    }
    async function verify(credentials: NonNullable<typeof tokens>) {
      try {
        const client = recoveryClient()
        const session = await client.setSession(credentials)
        if (session.error || !session.data.session) throw Error()
        const { data, error } = await client.getUser()
        if (error || !data.user?.email) throw Error()
        auth.current = client
        setEmail(data.user.email)
        setStatus('ready')
      } catch {
        setStatus('invalid')
      }
    }
    void verify(tokens)
  }, [])
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const client = auth.current
    if (!client || busy) return
    const form = e.currentTarget
    const values = new FormData(form)
    const password = String(values.get('password') ?? '')
    const message = passwordError(password, String(values.get('confirm') ?? ''))
    setError(message)
    if (message) return
    setBusy(true)
    try {
      const { error } = await client.updateUser({ password })
      if (error) {
        if (error.status === 401 || error.status === 403 || error.code === 'session_not_found')
          return setStatus('invalid')
        if (error.code === 'same_password') return setError('Scegli una password diversa dalla precedente.')
        if (error.code === 'weak_password')
          return setError('Scegli una password più sicura, con lettere, numeri e simboli.')
        throw error
      }
      form.reset()
      auth.current = null
      setStatus('saved')
      await client.signOut({ scope: 'global' }).catch(() => {})
    } catch {
      setError('Impossibile aggiornare la password. Riprova o richiedi un nuovo link.')
    } finally {
      setBusy(false)
    }
  }
  if (status === 'checking') return <p role="status">Verifica del link in corso…</p>
  if (status === 'invalid')
    return (
      <>
        <h1 className="font-serif text-5xl">Link non valido o scaduto</h1>
        <p>Apri il link più recente ricevuto via email oppure richiedine uno nuovo.</p>
        <Link className="underline" href={matis ? '/matis/recupero' : '/recupero'}>
          Richiedi un nuovo link
        </Link>
      </>
    )
  if (status === 'saved')
    return (
      <>
        <h1 className="font-serif text-5xl">Password aggiornata</h1>
        <p role="status">Ora puoi accedere con la nuova password.</p>
        <a className="rounded-full bg-primary p-3 text-center text-primary-foreground" href={matis ? '/matis' : '/login'}>
          Accedi
        </a>
      </>
    )
  return (
    <>
      <h1 className="font-serif text-5xl">Nuova password</h1>
      <p className="break-all">{email}</p>
      <form onSubmit={submit} className="grid gap-5 rounded-3xl border bg-card p-6">
        {['password', 'confirm'].map((name) => (
          <label key={name} className="text-sm font-medium">
            {name === 'password' ? 'Nuova password · almeno 8 caratteri' : 'Conferma la nuova password'}
            <Input
              name={name}
              className="mt-2 h-11 rounded-xl bg-background"
              autoComplete="new-password"
              type="password"
              minLength={8}
              required
            />
          </label>
        ))}
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <Button type="submit" className="h-12 rounded-full" disabled={busy}>
          {busy ? 'Salvataggio…' : 'Salva la nuova password'}
        </Button>
      </form>
    </>
  )
}
