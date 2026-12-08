'use client'

// React context with the site settings for client components.

import { createContext, useContext } from 'react'
import { DEFAULT_SETTINGS, SiteSettings } from '@/lib/site-settings'

const SettingsContext = createContext<SiteSettings>(DEFAULT_SETTINGS)

/** Provided once in the root layout; client components read the editable site texts with useSettings(). */
export function SettingsProvider({
  settings,
  children
}: {
  settings: SiteSettings
  children: React.ReactNode
}) {
  return <SettingsContext.Provider value={settings}>{children}</SettingsContext.Provider>
}

export function useSettings(): SiteSettings {
  return useContext(SettingsContext)
}
