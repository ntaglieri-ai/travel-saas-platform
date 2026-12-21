'use client'
import { useEffect, useRef, useState } from 'react'
import { useAgency } from '@/components/agency-provider'
import { portalPath } from '@/lib/identity'
type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }
export function DeskInstall() {
  const { id, name } = useAgency()
  const dialog = useRef<HTMLDialogElement>(null)
  const [install, setInstall] = useState<InstallEvent | null>(null)
  const [message, setMessage] = useState('')
  const [origin, setOrigin] = useState('')
  const local = process.env.NEXT_PUBLIC_LOCAL_DESK === '1'
  useEffect(() => {
    setOrigin(location.origin)
    if (new URLSearchParams(location.search).has('installa')) dialog.current?.showModal()
    const capture = (e: Event) => {
      e.preventDefault()
      setInstall(e as InstallEvent)
    }
    const done = () => {
      setMessage('Installazione completata.')
      setInstall(null)
    }
    window.addEventListener('beforeinstallprompt', capture)
    window.addEventListener('appinstalled', done)
    return () => {
      window.removeEventListener('beforeinstallprompt', capture)
      window.removeEventListener('appinstalled', done)
    }
  }, [id])
  return (
    <>
      <button
        className="text-xs underline"
        onClick={() => {
          setMessage('')
          dialog.current?.showModal()
        }}
      >
        Accessi e app PC
      </button>
      <dialog
        ref={dialog}
        className="m-auto w-[min(94vw,460px)] whitespace-normal rounded-2xl bg-white p-6 text-slate-900 shadow-xl backdrop:bg-black/50"
      >
        <div className="grid gap-4 text-left text-sm">
          <h2 className="text-xl font-bold">{name}</h2>
          {local ? (
            <p>
              Installazione locale. I dati restano su questo PC. I collegamenti locali non sono utilizzabili da
              altri dispositivi.
            </p>
          ) : (
            [
              ['Accesso staff', '/login'],
              ['Portale viaggiatori', '/'],
            ].map(([label, path]) => {
              const url = origin + portalPath(path, id)
              return (
                <label key={path} className="grid gap-1 font-semibold">
                  {label}
                  <span className="flex items-center gap-3">
                    <input
                      readOnly
                      className="w-full min-w-0 rounded-lg border p-2 text-xs font-normal"
                      value={url}
                      onFocus={(e) => e.target.select()}
                    />
                    <button
                      className="underline"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(url)
                          setMessage(label + ' copiato.')
                        } catch {
                          setMessage('Seleziona e copia il collegamento.')
                        }
                      }}
                    >
                      Copia
                    </button>
                  </span>
                </label>
              )
            })
          )}
          <p>
            {local
              ? 'Apri il gestionale dalla scrivania con i servizi locali avviati.'
              : 'Il gestionale si apre in una finestra dedicata. Per lavorare serve Internet.'}
          </p>
          <button
            className="rounded-xl bg-slate-900 p-3 text-white"
            onClick={async () => {
              const manifest = document.querySelector<HTMLLinkElement>('link[rel="manifest"]')?.href
              if (!manifest?.includes('app=desk&agenzia=' + id)) {
                location.assign('/dashboard?installa=1')
                return
              }
              if (matchMedia('(display-mode: standalone)').matches)
                return setMessage('Hai già aperto l’app installata.')
              if (!install)
                return setMessage(
                  'In Chrome o Edge usa il comando di installazione nella barra degli indirizzi o nel menu del browser. Se l’app è già installata, aprila dal menu delle applicazioni.',
                )
              try {
                await install.prompt()
                const choice = await install.userChoice
                setMessage(choice.outcome === 'accepted' ? 'Installazione richiesta.' : 'Installazione annullata.')
              } catch {
                setMessage('Apri il menu del browser per installare l’app.')
              } finally {
                setInstall(null)
              }
            }}
          >
            Installa sul PC
          </button>
          <p role="status">{message}</p>
          <button onClick={() => dialog.current?.close()}>Chiudi</button>
        </div>
      </dialog>
    </>
  )
}
