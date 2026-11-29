const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

/** 12.5 → "R$ 12,50" */
export function formatPrice(value: number): string {
  return brl.format(value)
}

/** 12.5 → "12,50" (for pre-filling the price input) */
export function priceToInput(value: number): string {
  return value.toFixed(2).replace('.', ',')
}

/**
 * Parses prices typed the Brazilian way or the international way:
 * "12,50" · "1.234,56" · "1234.56" · "R$ 12" → number, or NaN when invalid.
 */
export function parsePrice(input: string): number {
  let value = String(input ?? '')
    .replace(/R\$/i, '')
    .replace(/\s/g, '')
  if (!value) return NaN

  if (value.includes(',')) {
    // Comma is the decimal separator; dots are thousands separators
    value = value.replace(/\./g, '').replace(',', '.')
  } else if (/^\d{1,3}(\.\d{3})+$/.test(value)) {
    // "1.234" or "1.234.567" with no comma → thousands separators
    value = value.replace(/\./g, '')
  }

  if (!/^\d+(\.\d{1,2})?$/.test(value)) return NaN
  return Number(value)
}

/** Product options are typed one per line (commas are kept, since "1,20m" is a valid Brazilian value). */
export function splitOptions(value: string): string[] {
  return String(value ?? '')
    .split(/[\n;]/)
    .map((v) => v.trim())
    .filter(Boolean)
}
