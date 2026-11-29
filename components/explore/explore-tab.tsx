'use client'

import { CuratedView } from '@/components/explore/curated-view'
import { ExploreHubCard } from '@/components/explore/explore-hub-card'
import { MyPlacesView } from '@/components/explore/my-places-view'
import { CURATED_POIS, type CuratedPoi, type PoiItem } from '@/lib/trip-data'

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

  if (view === 'curated') {
    return (
      <CuratedView savedSourceIds={savedSourceIds} onBack={back} onSave={onSaveCurated} onSchedule={onScheduleCurated} />
    )
  }

  const curatedCount = (CURATED_POIS || []).length

  return (
    <div className="flex flex-col gap-8">
      <div className="rise-in flex flex-col gap-2 pt-2">
        <p className="text-xs font-medium tracking-[0.24em] text-accent uppercase">Mattoni rossi e acqua</p>
        <h1 className="font-serif text-5xl leading-none text-balance">Esplora Amburgo</h1>
      </div>

      <nav aria-label="Sezioni di Esplora" className="flex flex-col gap-4">
        <div className="rise-in [animation-delay:80ms]">
          <ExploreHubCard
            title="I miei luoghi"
            eyebrow={`${pois.length} ${pois.length === 1 ? 'luogo salvato' : 'luoghi salvati'}`}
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
