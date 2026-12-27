'use client'

import { useLayoutEffect, useState } from 'react'
import { recoveryLanding } from '@/lib/recovery'

export function RecoveryLanding({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false)
  useLayoutEffect(() => {
    const target = recoveryLanding(window.location.hash)
    if (target) window.location.replace(target)
    else setReady(true)
  }, [])
  return ready ? children : <main role="status" className="min-h-dvh bg-slate-50 p-8 text-center">Apertura in corso…</main>
}
