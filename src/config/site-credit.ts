// Developer credit ("Desenvolvido por …") shown in the footer of every page.
// Edit src/config/site-credit.json to change it; this file only validates it.

import raw from './site-credit.json'

export interface SiteCredit {
  /** Text before the name, e.g. "Desenvolvido por" */
  label: string
  name: string
  /** Link opened in a new tab (must be https://) */
  url: string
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
  // Hidden when switched off or incomplete, so a half-filled file never shows a broken link
  if (data.enabled === false || !name || !isHttpsUrl(url)) return null
  const logoUrl = String(data.logoUrl ?? '').trim()
  return {
    label: String(data.label ?? '').trim(),
    name,
    url,
    logoUrl: logoUrl && (logoUrl.startsWith('/') || isHttpsUrl(logoUrl)) ? logoUrl : undefined
  }
}

/** The footer credit, or null when it is turned off or not filled in yet. */
export const siteCredit: SiteCredit | null = load()
