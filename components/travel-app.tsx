'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { AddTab, type EditorState } from '@/components/add/add-tab'
import { AlertsTab } from '@/components/alerts/alerts-tab'
import { BottomNav, type Tab } from '@/components/bottom-nav'
import { CloudSyncStarter } from '@/components/cloud-sync-starter'
import { ExploreTab, type ExploreView } from '@/components/explore/explore-tab'
import { ReminderWatcher } from '@/components/reminder-watcher'
import { ServiceWorkerRegister } from '@/components/service-worker-register'
import { TripHeader } from '@/components/trip-header'
import { AgencyProgram } from '@/components/trip/agency-program'
import { TripTab } from '@/components/trip/trip-tab'
import { ITEM_KINDS } from '@/lib/categories'
import { itemsStore, usePersistentStore } from '@/lib/storage'
import { buildTimeline } from '@/lib/timeline'
import { placeName, useTripMeta } from '@/lib/trip-meta'
import type { CuratedPoi, ItemKind, PoiCategory, PoiItem, ReservationCategory, TripItem } from '@/lib/trip-data'

function itemName(item: TripItem) {
  switch (item.kind) {
    case 'trasporto':
      return [item.carrier, item.number].filter(Boolean).join(' ') || `${item.from} → ${item.to}`
    case 'prenotazione':
      return item.title
    default:
      return item.name
  }
}

const RESERVATION_FOR_POI: Record<PoiCategory, ReservationCategory> = {
  architettura: 'museo',
  cibo: 'ristorante',
  cultura: 'museo',
  notte: 'evento',
  altro: 'altro',
}

export function TravelApp() {
  const [tab, setTab] = useState<Tab>('viaggio')
  const [exploreView, setExploreView] = useState<ExploreView>('hub')
  const [editor, setEditor] = useState<EditorState>({ kind: 'trasporto', nonce: 0 })
  const items = usePersistentStore(itemsStore)
  const place = placeName(useTripMeta())
  const entries = buildTimeline(items)
  const myPois = (items || []).filter((item): item is PoiItem => item.kind === 'poi')

  const goTo = (next: Tab) => {
    setTab(next)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  const openEditor = (state: Omit<EditorState, 'nonce'>) => {
    setEditor((prev) => ({ ...state, nonce: prev.nonce + 1 }))
    goTo('aggiungi')
  }

  const handleTabChange = (next: Tab) => {
    if (next === 'esplora' && tab === 'esplora') setExploreView('hub')
    if (next === 'aggiungi' && editor.item) setEditor((prev) => ({ kind: prev.kind, nonce: prev.nonce + 1 }))
    goTo(next)
  }

  const handleSave = (item: TripItem) => {
    const exists = items.some((existing) => existing.id === item.id)
    itemsStore.set((prev) =>
      exists
        ? (prev || []).map((existing) => (existing.id === item.id ? item : existing))
        : [...(prev || []), item],
    )
    toast.success(exists ? 'Modifiche salvate' : `${ITEM_KINDS[item.kind].short} aggiunto al viaggio`, {
      description: itemName(item),
    })
    setEditor((prev) => ({ kind: item.kind, nonce: prev.nonce + 1 }))
    if (item.kind === 'poi') setExploreView('mine')
    goTo(item.kind === 'poi' ? 'esplora' : 'viaggio')
  }

  const handleDelete = (item: TripItem) => {
    itemsStore.set((prev) => (prev || []).filter((existing) => existing.id !== item.id))
    toast('Elemento eliminato', {
      description: itemName(item),
      action: { label: 'Annulla', onClick: () => itemsStore.set((prev) => [...(prev || []), item]) },
    })
  }

  const scheduleVisit = (place: { name: string; address: string; notes: string; category: PoiCategory }) =>
    openEditor({
      kind: 'prenotazione',
      draft: {
        title: place.name,
        location: place.address,
        notes: place.notes,
        category: RESERVATION_FOR_POI[place.category] ?? 'altro',
      },
    })

  const handleSaveCurated = (poi: CuratedPoi) => {
    if ((myPois || []).some((saved) => saved.sourceId === poi.id)) return
    const saved: PoiItem = {
      id: crypto.randomUUID(),
      kind: 'poi',
      name: poi.name,
      area: poi.address,
      category: poi.category,
      priority: 'media',
      notes: poi.tip,
      status: 'todo',
      sourceId: poi.id,
    }
    itemsStore.set((prev) => [...(prev || []), saved])
    toast.success('Salvato nei tuoi luoghi', {
      description: poi.name,
      action: { label: 'Aggiungi al viaggio', onClick: () => handleScheduleCurated(poi) },
    })
  }

  const handleScheduleCurated = (poi: CuratedPoi) =>
    scheduleVisit({ name: poi.name, address: poi.address, notes: poi.tip, category: poi.category })

  const handleSchedulePoi = (poi: PoiItem) =>
    scheduleVisit({
      name: poi.name,
      address: [poi.area, place].filter(Boolean).join(', '),
      notes: poi.notes,
      category: poi.category,
    })

  const toggleVisited = (poi: PoiItem) => {
    itemsStore.set((prev) =>
      (prev || []).map((item) =>
        item.id === poi.id && item.kind === 'poi'
          ? { ...item, status: item.status === 'done' ? 'todo' : 'done' }
          : item,
      ),
    )
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <TripHeader />

      <main className="mx-auto w-full max-w-2xl flex-1 px-4 pt-5 pb-32">
        {tab === 'viaggio' && (
          <>
            <AgencyProgram />
            <TripTab
              entries={entries}
              onAdd={() => openEditor({ kind: editor.item ? 'trasporto' : editor.kind })}
              onEdit={(item) => openEditor({ kind: item.kind, item })}
              onDelete={handleDelete}
            />
          </>
        )}
        {tab === 'aggiungi' && (
          <AddTab
            editor={editor}
            onKindChange={(kind: ItemKind) => setEditor((prev) => ({ kind, nonce: prev.nonce + 1 }))}
            onApplyDraft={(kind, values) =>
              setEditor((prev) => ({ kind, draft: values, autofilled: Object.keys(values), nonce: prev.nonce + 1 }))
            }
            onSave={handleSave}
            onCancelEdit={() => {
              const backTo = editor.kind === 'poi' ? 'esplora' : 'viaggio'
              setEditor((prev) => ({ kind: prev.kind, nonce: prev.nonce + 1 }))
              goTo(backTo)
            }}
          />
        )}
        {tab === 'esplora' && (
          <ExploreTab
            view={exploreView}
            onViewChange={(view) => {
              setExploreView(view)
              window.scrollTo({ top: 0, behavior: 'instant' })
            }}
            myPois={myPois}
            onSaveCurated={handleSaveCurated}
            onScheduleCurated={handleScheduleCurated}
            onSchedulePoi={handleSchedulePoi}
            onNewPoi={() => openEditor({ kind: 'poi' })}
            onEditPoi={(poi) => openEditor({ kind: 'poi', item: poi })}
            onDeletePoi={handleDelete}
            onToggleVisited={toggleVisited}
          />
        )}
        {tab === 'avvisi' && <AlertsTab entries={entries} />}
      </main>

      <BottomNav tab={tab} onChange={handleTabChange} entries={entries} />
      <ReminderWatcher entries={entries} />
      <ServiceWorkerRegister />
      <CloudSyncStarter />
    </div>
  )
}
