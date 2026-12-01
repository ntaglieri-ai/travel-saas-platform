'use client'

import { ArrowUpRight, MapPinned } from 'lucide-react'
import { CuratedView } from '@/components/explore/curated-view'
import { ExploreHubCard } from '@/components/explore/explore-hub-card'
import { MyPlacesView } from '@/components/explore/my-places-view'
import { CURATED_POIS, type CuratedPoi, type PoiItem } from '@/lib/trip-data'
import { isHamburg, placeName, tripCover, useTripMeta } from '@/lib/trip-meta'

export type ExploreView = 'hub' | 'mine' | 'curated'

type ExploreTabProps = {
  view: ExploreView
  onViewChange: (view: ExploreView) => void
  myPois: PoiItem[]
  onSaveCurated: (poi: CuratedPoi) => void
  onScheduleCurated: (poi: CuratedPoi) => void
  onNewPoi: () => void
  onEditPoi: (poi: PoiItem) => void
  onDeletePoi: (poi: PoiItem) => void
  onToggleVisited: (poi: PoiItem) => void
  onSchedulePoi: (poi: PoiItem) => void
}

export function ExploreTab({
  view,
  onViewChange,
  myPois,
  onSaveCurated,
  onScheduleCurated,
  onNewPoi,
  onEditPoi,
  onDeletePoi,
  onToggleVisited,
  onSchedulePoi,
}: ExploreTabProps) {
  const meta = useTripMeta()
  const place = placeName(meta)
  const hamburg = isHamburg(meta.destination)
  const pois = myPois || []
  const savedSourceIds = new Set(pois.map((poi) => poi?.sourceId).filter((id): id is string => Boolean(id)))
  const back = () => onViewChange('hub')

  if (view === 'mine') {
    return (
      <MyPlacesView
        pois={pois}
        onBack={back}
        onNew={onNewPoi}
        onEdit={onEditPoi}
        onDelete={onDeletePoi}
        onToggleVisited={onToggleVisited}
        onSchedule={onSchedulePoi}
      />
    )
  }

  if (view === 'curated' && hamburg) {
    return (
      <CuratedView savedSourceIds={savedSourceIds} onBack={back} onSave={onSaveCurated} onSchedule={onScheduleCurated} />
    )
  }

  const curatedCount = (CURATED_POIS || []).length
  const savedLabel = `${pois.length} ${pois.length === 1 ? 'luogo salvato' : 'luoghi salvati'}`

  if (!hamburg) {
    const cover = tripCover(meta)
    const mapsHref = `https://www.google.com/maps/search/${encodeURIComponent(
      ['cosa vedere', place].filter(Boolean).join(' '),
    )}`

    return (
      <div className="flex flex-col gap-8">
        <div className="rise-in flex flex-col gap-2 pt-2">
          <p className="text-xs font-medium tracking-[0.24em] text-accent uppercase">La tua guida</p>
          <h1 className="font-serif text-5xl leading-none text-balance">{place ? `Esplora ${place}` : 'Esplora'}</h1>
        </div>

        <nav aria-label="Sezioni di Esplora" className="flex flex-col gap-4">
          <div className="rise-in [animation-delay:80ms]">
            <ExploreHubCard
              title="I miei luoghi"
              eyebrow={savedLabel}
              description="Musei, ristoranti e scorci da non perdere: la tua selezione personale"
              image={cover.url}
              imageAlt={cover.alt}
              onOpen={() => onViewChange('mine')}
              priority
            />
          </div>
          <a
            href={mapsHref}
            target="_blank"
            rel="noopener noreferrer"
            className="rise-in group flex items-center gap-4 rounded-3xl border bg-card p-5 transition-colors [animation-delay:160ms] hover:border-accent"
          >
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-accent/10">
              <MapPinned className="size-5 text-accent" aria-hidden="true" />
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="font-serif text-2xl leading-tight">Cerca su Google Maps</span>
              <span className="text-sm text-muted-foreground text-pretty">
                {place ? `Cosa vedere a ${place}, con recensioni e foto` : 'Cosa vedere, con recensioni e foto'}
              </span>
            </span>
            <ArrowUpRight
              className="size-5 shrink-0 text-muted-foreground transition-colors group-hover:text-accent"
              aria-hidden="true"
            />
          </a>
        </nav>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="rise-in flex flex-col gap-2 pt-2">
        <p className="text-xs font-medium tracking-[0.24em] text-accent uppercase">Mattoni rossi e acqua</p>
        <h1 className="font-serif text-5xl leading-none text-balance">Esplora {place}</h1>
      </div>

      <nav aria-label="Sezioni di Esplora" className="flex flex-col gap-4">
        <div className="rise-in [animation-delay:80ms]">
          <ExploreHubCard
            title="I miei luoghi"
            eyebrow={savedLabel}
            description="La tua selezione personale"
            image="/images/landungsbruecken.png"
            imageAlt="I pontili dei Landungsbrücken sull'Elba all'ora blu"
            onOpen={() => onViewChange('mine')}
            priority
          />
        </div>
        <div className="rise-in [animation-delay:160ms]">
          <ExploreHubCard
            title="Consigliati da chi ci vive"
            eyebrow={`${curatedCount} indirizzi`}
            description="Indirizzi autentici e chicche locali"
            image="/images/elbphilharmonie.png"
            imageAlt="L'Elbphilharmonie illuminata sopra i magazzini in mattoni della Speicherstadt"
            onOpen={() => onViewChange('curated')}
          />
        </div>
      </nav>
    </div>
  )
}
