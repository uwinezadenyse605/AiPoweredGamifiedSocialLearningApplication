import { useState } from 'react'
import type { AnalyticsWindow, AnalyticsTab, AdminFilter } from '../admin/types'
import type { CatalogTab } from '../admin/types'

export function useAnalytics() {
  const [analyticsWindow, setAnalyticsWindow] = useState<AnalyticsWindow>('30d')
  const [analyticsFilter, setAnalyticsFilter] = useState<AdminFilter>('all')
  const [activeAnalyticsTab, setActiveAnalyticsTab] = useState<AnalyticsTab>('faqs')

  return {
    analyticsWindow,
    setAnalyticsWindow,
    analyticsFilter,
    setAnalyticsFilter,
    activeAnalyticsTab,
    setActiveAnalyticsTab,
  }
}

export function useCatalogView() {
  const [activeCatalogTab, setActiveCatalogTab] = useState<CatalogTab>('rewards')

  return {
    activeCatalogTab,
    setActiveCatalogTab,
  }
}
