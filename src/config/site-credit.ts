// Developer credit ("Desenvolvido por …") shown in the footer of every page.
// Edit src/config/site-credit.json to change it; this file only validates it.

import raw from './site-credit.json'

export interface SiteCredit {
  /** Text before the name, e.g. "Desenvolvido por" */
  label: string
  name: string
  /** Link opened in a new tab (https://). Optional: without it the name is shown as plain text */
  url?: string
  /** Optional logo: a path in /public ("/credit-logo.png") or an https:// URL */
  logoUrl?: string
}

function isHttpsUrl(value: string): boolean {
  try {
    return new URL(value).protocol === 'https:'
  } catch {
    return false
  }
}

function load(): SiteCredit | null {
  const data = raw as Partial<SiteCredit> & { enabled?: boolean }
  const name = String(data.name ?? '').trim()
  const url = String(data.url ?? '').trim()
  // Hidden when switched off or without a name. A url that isn't https:// is ignored (no broken links)
  if (data.enabled === false || !name) return null
  const logoUrl = String(data.logoUrl ?? '').trim()
  return {
    label: String(data.label ?? '').trim(),
    name,
    url: isHttpsUrl(url) ? url : undefined,
    logoUrl: logoUrl && (logoUrl.startsWith('/') || isHttpsUrl(logoUrl)) ? logoUrl : undefined
  }
}

/** The footer credit, or null when it is turned off or not filled in yet. */
export const siteCredit: SiteCredit | null = load()
