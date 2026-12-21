'use client'

import { portalPath } from '@/lib/identity'
import { ArrowLeft, Loader2, LockKeyhole, MailCheck } from 'lucide-react'
import Link from 'next/link'
import { useActionState, useId, useState } from 'react'
import { useAgency } from '@/components/agency-provider'
import { BrandLogo } from '@/components/brand-logo'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'
import { signIn, signUp, type AuthState } from './actions'

type Mode = 'signin' | 'signup'

export function LoginForm({ next, linkError }: { next: string; linkError: boolean }) {
  const agency = useAgency()
  const [mode, setMode] = useState<Mode>('signin')

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="bg-primary text-primary-foreground">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 pt-[calc(env(safe-area-inset-top)+0.75rem)] pb-3">
          <Link
            href={portalPath('/', agency.id)}
            className="-ml-2 flex items-center gap-2 rounded-full px-2 py-1.5 text-sm text-primary-foreground/80 transition-colors hover:bg-primary-foreground/10 hover:text-primary-foreground"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Torna alla home
          </Link>
          <p className="flex min-w-0 items-center gap-2">
            <BrandLogo logoUrl={agency.logoUrl} name={agency.name} className="h-6" />
            <span className="truncate font-serif text-xl leading-none tracking-tight">
              {agency.id ? agency.name : 'Area riservata'}
            </span>
          </p>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-8 px-4 py-12">
        <div className="rise-in flex flex-col gap-3">
          <p className="text-xs font-medium tracking-[0.24em] text-accent uppercase">Area agenzia</p>
          <h1 className="font-serif text-5xl leading-none text-balance">
            {mode === 'signin' ? 'Bentornato' : 'Crea il tuo accesso'}
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground text-pretty">
            Il gestionale è riservato allo staff {agency.id ? 'di ' + agency.name : 'dell’agenzia'}. I viaggiatori
            aprono il proprio viaggio dalla home, con codice e PIN.
          </p>
        </div>

        <div className="rise-in flex flex-col gap-6 rounded-3xl border bg-card p-6">
          {process.env.NEXT_PUBLIC_LOCAL_DESK !== '1' && (
            <div
              role="tablist"
              aria-label="Accesso"
              className="grid grid-cols-2 gap-1 rounded-full bg-secondary p-1"
            >
              {(['signin', 'signup'] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  role="tab"
                  aria-selected={mode === value}
                  onClick={() => setMode(value)}
                  className={cn(
                    'h-9 rounded-full text-sm font-medium transition-colors',
                    mode === value
                      ? 'bg-card text-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {value === 'signin' ? 'Accedi' : 'Crea account'}
                </button>
              ))}
            </div>
          )}

          {linkError && (
            <p className="rounded-xl bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive">
              Il link di conferma non è valido o è scaduto. Accedi oppure crea di nuovo l’account.
            </p>
          )}

          {/* Keyed by mode so each form keeps its own action state. */}
          <AuthForm key={mode} mode={mode} next={next} />
        </div>
      </main>
    </div>
  )
}

function AuthForm({ mode, next }: { mode: Mode; next: string }) {
  const agency = useAgency()
  const id = useId()
  const [state, action, pending] = useActionState<AuthState, FormData>(mode === 'signin' ? signIn : signUp, {})

  if (state.notice) {
    return (
      <div className="flex flex-col items-center gap-3 py-4 text-center" role="status">
        <span className="flex size-12 items-center justify-center rounded-full bg-accent/10">
          <MailCheck className="size-5 text-accent" aria-hidden="true" />
        </span>
        <p className="font-serif text-2xl leading-tight">Controlla la posta</p>
        <p className="text-sm leading-relaxed text-muted-foreground text-pretty">{state.notice}</p>
        {state.email && <p className="font-medium">{state.email}</p>}
      </div>
    )
  }

  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      <input type="hidden" name="next" value={next} />
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${id}-email`}>Email</Label>
        <Input
          id={`${id}-email`}
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          defaultValue={state.email}
          required
          className="h-11 rounded-xl bg-background px-3.5"
        />
      </div>
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Label htmlFor={`${id}-password`}>Password</Label>
          {process.env.NEXT_PUBLIC_LOCAL_DESK !== '1' && mode === 'signin' && (
            <Link href={portalPath('/recupero', agency.id)} className="text-sm underline underline-offset-4">
              Password dimenticata?
            </Link>
          )}
        </div>
        <Input
          id={`${id}-password`}
          name="password"
          type="password"
          autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
          minLength={8}
          required
          aria-describedby={mode === 'signup' ? `${id}-hint` : undefined}
          className="h-11 rounded-xl bg-background px-3.5"
        />
        {mode === 'signup' && (
          <p id={`${id}-hint`} className="text-xs text-muted-foreground">
            Almeno 8 caratteri.
          </p>
        )}
      </div>

      {state.error && (
        <p className="text-sm font-medium text-destructive" role="alert">
          {state.error}
        </p>
      )}

      <Button type="submit" size="lg" disabled={pending} className="h-12 rounded-full text-base">
        {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <LockKeyhole aria-hidden="true" />}
        {mode === 'signin' ? 'Accedi' : 'Crea account'}
      </Button>
    </form>
  )
}
