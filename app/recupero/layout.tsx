import Link from 'next/link'
import type { Metadata } from 'next'
import { ArrowLeft } from 'lucide-react'

export const metadata: Metadata = {
  title: 'Recupero password · VoyageDesk',
  referrer: 'no-referrer',
  robots: { index: false, follow: false },
}

export default function RecoveryLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="bg-primary text-primary-foreground">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-5 py-4">
          <Link className="flex items-center gap-2 text-sm" href="/login">
            <ArrowLeft className="size-4" />
            Torna al login
          </Link>
          <span className="font-serif text-2xl">VoyageDesk</span>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-4 px-5 py-10">
        <p className="text-xs font-medium uppercase tracking-[.24em] text-accent">Area agenzia</p>
        {children}
      </main>
    </div>
  )
}
