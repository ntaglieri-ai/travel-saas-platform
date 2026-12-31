import { Viewer } from './viewer'
export const viewport = { width: 'device-width', initialScale: 1, userScalable: true, themeColor: '#0a3854' }
export const metadata = { title: { absolute: 'Proposta di viaggio' }, description: 'Consulta il programma e i servizi della tua proposta di viaggio.', robots: { index: false, follow: false } }
export default function Page() {
  return (
    <main className="min-h-dvh bg-[#edf4f7] px-3 py-4 sm:px-7 sm:py-8">
      <Viewer />
    </main>
  )
}
