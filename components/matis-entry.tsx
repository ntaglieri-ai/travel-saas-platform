'use client'
import { useActionState, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { signIn, type AuthState } from '@/app/login/actions'
import { MatisMark } from './dashboard/matis-mark'
export function MatisEntry({ children }: { children?: React.ReactNode }) {
  const [state, submit, pending] = useActionState<AuthState, FormData>(signIn, {})
  const [visible, toggle] = useState(false)
  return (
    <main className="mt-entry">
      <div className="mt-inner">
        <MatisMark />
        {children ? (
          <div className="grid gap-5">
            {children}
            <a href="/matis">← Torna all’accesso</a>
          </div>
        ) : (
          <>
            <h1>Accesso operatori</h1>

            <form action={submit}>
              <input type="hidden" name="next" value="/matis" />
              <label htmlFor="m-email">Email</label>
              <input
                id="m-email"
                type="email"
                name="email"
                autoComplete="username"
                required
                defaultValue={state.email}
              />
              <div className="flex justify-between gap-2">
                <label htmlFor="m-password">Password</label>
                <a href="/matis/recupero">Password dimenticata?</a>
              </div>
              <div className="relative">
                <input
                  id="m-password"
                  type={visible ? 'text' : 'password'}
                  name="password"
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 px-4"
                  aria-label={visible ? 'Nascondi password' : 'Mostra password'}
                  onClick={() => toggle(!visible)}
                >
                  {visible ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
              {state.error && (
                <p role="alert" className="text-red-700">
                  {state.error}
                </p>
              )}
              <button type="submit" className="mt-go" disabled={pending}>
                {pending ? 'Accesso in corso…' : 'Accedi'}
              </button>
            </form>
          </>
        )}
      </div>
    </main>
  )
}
