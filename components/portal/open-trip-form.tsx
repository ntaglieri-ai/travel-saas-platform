'use client'

import { ArrowRight, Loader2 } from 'lucide-react'
import { useActionState, useId, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { openTrip, type OpenTripState } from '@/app/open-trip-action'

export function OpenTripForm() {
  const id = useId()
  const [state, action, pending] = useActionState<OpenTripState, FormData>(openTrip, {})
  // Controlled, so a wrong attempt keeps the code; the PIN field resets with the form.
  const [code, setCode] = useState('')

  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_7.5rem]">
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${id}-code`}>Codice viaggio</Label>
          <Input
            id={`${id}-code`}
            name="code"
            value={code}
            onChange={(event) => setCode(event.target.value)}
            placeholder="Es. rossi-parigi-x82a"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            required
            className="h-12 rounded-xl bg-background px-3.5 font-mono text-sm"
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${id}-pin`}>PIN</Label>
          <Input
            id={`${id}-pin`}
            name="pin"
            inputMode="numeric"
            pattern="\d{4}"
            maxLength={4}
            placeholder="0000"
            autoComplete="one-time-code"
            className="h-12 rounded-xl bg-background px-3.5 text-center font-mono text-lg tracking-[0.4em]"
          />
        </div>
      </div>

      {state.error ? (
        <p className="rounded-xl bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive" role="alert">
          {state.error}
        </p>
      ) : (
        <p className="text-xs leading-relaxed text-muted-foreground">
          Li trovi nel messaggio dell’agenzia. Hai ricevuto un link? Puoi aprirlo direttamente, oppure incollarlo qui.
        </p>
      )}

      <Button type="submit" size="lg" disabled={pending} className="h-12 rounded-full text-base">
        {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
        Apri il mio itinerario
        {!pending && <ArrowRight aria-hidden="true" />}
      </Button>
    </form>
  )
}
