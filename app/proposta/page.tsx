import { Viewer } from './viewer'
export const metadata = { title: 'Proposta di viaggio', robots: { index: false, follow: false } }
export default function Page() {
  return (
    <main className="min-h-dvh bg-slate-100 px-3 py-5 sm:py-12">
      <Viewer />
    </main>
  )
}
