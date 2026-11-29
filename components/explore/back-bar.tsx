import { ArrowLeft } from 'lucide-react'

export function BackBar({ onBack }: { onBack: () => void }) {
  return (
    <div className="sticky top-16 z-20 -mx-4 -mt-5 bg-background/90 px-4 py-3 backdrop-blur-md">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 rounded-full border bg-card px-4 py-2 text-sm font-medium transition-colors hover:border-foreground/30 active:scale-[0.98]"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Torna a Esplora
      </button>
    </div>
  )
}
