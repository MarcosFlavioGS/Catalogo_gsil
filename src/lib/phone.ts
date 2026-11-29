import { normalizePhone } from '@/lib/site-settings'

/** "5511912345678" → "+55 (11) 91234-5678"; falls back to the raw digits for unexpected formats. */
export function formatPhoneDisplay(phone: string): string {
  const digits = normalizePhone(phone)
  const match = digits.match(/^(55)(\d{2})(\d{4,5})(\d{4})$/)
  if (!match) return digits
  const [, country, area, first, last] = match
  return `+${country} (${area}) ${first}-${last}`
}
