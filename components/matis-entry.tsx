'use client'
import { useActionState, useState } from 'react'
import { ArrowRight, Eye, EyeOff, MapPin } from 'lucide-react'
import { signIn, type AuthState } from '@/app/login/actions'
import { MatisMark } from './dashboard/matis-mark'
import { examples } from '@/app/matis/esempi'
export function MatisEntry({ children }: { children?: React.ReactNode }) {
  const [state, submit, pending] = useActionState<AuthState, FormData>(signIn, {})
  const [visible, toggle] = useState(false)
  return (
    <main className="mt-entry">
      <div
        className="mt-view"
        style={{
          backgroundImage: 'linear-gradient(180deg,#062a4008 20%,#03243dde),url(' + examples[1].photo + ')',
        }}
      >
        <div>
          <span className="flex items-center gap-2">
            <MapPin size={16} /> Santorini · Grecia
          </span>
          <h2>
            Il viaggio inizia
            <br />
            qui ad Avezzano.
          </h2>
        </div>
      </div>
      <div className="mt-panel">
        <div className="mt-inner">
          <MatisMark />
          {children ? (
            <div className="grid gap-5">
              {children}
              <a href="/matis">← Torna all’accesso</a>
            </div>
          ) : (
            <>
              <h1>Area riservata</h1>
              <p>Accedi con il tuo account Matis Travel.</p>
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
                  <ArrowRight size={18} />
                </button>
              </form>
              <div className="mt-explore">
                <strong>Esplora la demo</strong>
                <a href="/matis/area">
                  Area operatore <ArrowRight size={16} />
                </a>
                <a href="/matis/viaggio">
                  Il viaggio sul telefono <ArrowRight size={16} />
                </a>
              </div>
            </>
          )}
        </div>
      </div>
    </main>
  )
}
