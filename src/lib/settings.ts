// Reads/saves the editable site texts (site_settings table, one row), cached with tag "settings".
import 'server-only'
import { neon } from '@neondatabase/serverless'
import { unstable_cache } from 'next/cache'
import { DEFAULT_SETTINGS, SiteSettings } from '@/lib/site-settings'

export const SETTINGS_CACHE_TAG = 'settings'

async function fetchSettings(): Promise<SiteSettings> {
  const url = process.env.DATABASE_URL
  if (!url) return DEFAULT_SETTINGS
  try {
    const rows = (await neon(url)`SELECT data FROM site_settings WHERE id = 'main'`) as {
      data: Partial<SiteSettings>
    }[]
    return { ...DEFAULT_SETTINGS, ...(rows[0]?.data ?? {}) }
  } catch (error) {
    // Table not created yet (run `npm run db:setup`) → fall back to defaults instead of breaking the site
    console.error('Falha ao ler configurações do site:', error)
    return DEFAULT_SETTINGS
  }
}

export const getSettings = unstable_cache(fetchSettings, ['site-settings'], {
  tags: [SETTINGS_CACHE_TAG],
  revalidate: 300
})

export async function saveSettings(data: SiteSettings): Promise<void> {
  const url = process.env.DATABASE_URL
  if (!url) throw new Error('DATABASE_URL não configurada')
  await neon(url)`
    INSERT INTO site_settings (id, data, updated_at) VALUES ('main', ${JSON.stringify(data)}::jsonb, now())
    ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()
  `
}
