'use client'

import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { DEFAULT_AGENCY, type Agency } from '@/lib/agency'
import { applyBrandToDocument } from '@/lib/brand-colors'

type AgencyContextValue = {
  agency: Agency
  /** Replaces the agency in memory (after a save) and repaints the brand colors at once. */
  setAgency: (agency: Agency) => void
}

const AgencyContext = createContext<AgencyContextValue>({ agency: DEFAULT_AGENCY, setAgency: () => undefined })

export function AgencyProvider({ initialAgency, children }: { initialAgency: Agency; children: React.ReactNode }) {
  const [agency, setAgency] = useState(initialAgency)

  // A server refresh (router.refresh, revalidation) hands down a newer row.
  useEffect(() => setAgency(initialAgency), [initialAgency])

  // The first paint already has the colors inline on <html>; this keeps them in step afterwards.
  useEffect(() => applyBrandToDocument(agency), [agency])

  const value = useMemo(() => ({ agency, setAgency }), [agency])
  return <AgencyContext.Provider value={value}>{children}</AgencyContext.Provider>
}

export function useAgency() {
  return useContext(AgencyContext).agency
}

export function useSetAgency() {
  return useContext(AgencyContext).setAgency
}
