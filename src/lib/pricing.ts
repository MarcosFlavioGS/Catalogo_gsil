// Product pricing. Pure functions, used by the browser (product page, cart) and by the server
// (checkout recomputes everything, so prices sent by the browser are never trusted).
//
// Two modes per product:
//   • fixed price  — `product.price` per unit (when the product has no price tables)
//   • by weight    — roll weight (kg) × R$/kg of the active price table
//       weight (kg) = largura (m) × metragem (m) × gramatura (g/m²) ÷ 1000
//     The active table is the one with the highest "a partir de" quantity that the customer reached,
//     counting every size of that product in the cart.

/** Price tables per product */
export const MAX_TIERS = 6

export interface PriceTier {
  /** Shown to customers, e.g. "Varejo", "Atacado" */
  name: string
  pricePerKg: number
  /** Table applies from this many units of the product (the first table is always 1) */
  minQuantity: number
}

export interface PricedProduct {
  price: number
  priceTiers?: PriceTier[]
}

export interface ChosenOptions {
  size?: string
  weight?: string
  length?: string
}

export interface UnitPrice {
  unitPrice: number
  /** Present when the price came from a table */
  tier?: PriceTier
  weightKg?: number
}

const round2 = (n: number) => Math.round(n * 100) / 100

/** "91,4" → 91.4 · "1.000" → 1000 · "1.5" → 1.5 */
function parseLocaleNumber(raw: string): number | null {
  let value = raw.trim()
  if (!value) return null
  if (value.includes(',')) value = value.replace(/\./g, '').replace(',', '.')
  else if (/^\d{1,3}(\.\d{3})+$/.test(value)) value = value.replace(/\./g, '')
  const n = Number(value)
  return Number.isFinite(n) && n > 0 ? n : null
}

function parseMeasure(text: string, defaultUnit: 'cm' | 'm'): number | null {
  const match = String(text ?? '')
    .toLowerCase()
    .replace(/\s+/g, '')
    .match(/^([\d.,]+)(mm|cm|m)?$/)
  if (!match) return null
  const n = parseLocaleNumber(match[1])
  if (n === null) return null
  const unit = match[2] ?? defaultUnit
  return unit === 'mm' ? n / 1000 : unit === 'cm' ? n / 100 : n
}

/** Width option → meters. "70cm" → 0.7 · "91,4cm" → 0.914 · "1,20m" → 1.2 · "70" → 0.7 (cm assumed) */
export function parseWidthMeters(text: string): number | null {
  return parseMeasure(text, 'cm')
}

/** Length option → meters. "100m" → 100 · "1.000m" → 1000 · "250" → 250 (m assumed) */
export function parseLengthMeters(text: string): number | null {
  return parseMeasure(text, 'm')
}

/** Grammage option → g/m². "20g/m²" · "20 g" · "20gr" · "20" → 20 */
export function parseGrammage(text: string): number | null {
  const match = String(text ?? '')
    .toLowerCase()
    .replace(/\s+/g, '')
    .match(/^([\d.,]+)(g|gr|grs|gsm)?(\/m(²|2))?$/)
  return match ? parseLocaleNumber(match[1]) : null
}

/** Roll weight in kg, or null when an option is missing or can't be read. */
export function rollWeightKg(options: ChosenOptions): number | null {
  const width = parseWidthMeters(options.size ?? '')
  const length = parseLengthMeters(options.length ?? '')
  const grammage = parseGrammage(options.weight ?? '')
  if (width === null || length === null || grammage === null) return null
  return (width * length * grammage) / 1000
}

export function sortTiers(tiers: PriceTier[] | undefined): PriceTier[] {
  return [...(tiers ?? [])].sort((a, b) => a.minQuantity - b.minQuantity)
}

export function hasPriceTables(product: PricedProduct): boolean {
  return (product.priceTiers?.length ?? 0) > 0
}

/** The table that applies for this total quantity of the product. */
export function tierForQuantity(tiers: PriceTier[] | undefined, quantity: number): PriceTier | undefined {
  const sorted = sortTiers(tiers)
  let active = sorted[0]
  for (const tier of sorted) if (quantity >= tier.minQuantity) active = tier
  return active
}

/** Unit price for the chosen options, given how many units of this product are being bought in total. */
export function unitPrice(product: PricedProduct, options: ChosenOptions, totalQuantity: number): UnitPrice {
  if (hasPriceTables(product)) {
    const weightKg = rollWeightKg(options)
    const tier = tierForQuantity(product.priceTiers, Math.max(1, totalQuantity))
    if (weightKg !== null && tier) return { unitPrice: round2(weightKg * tier.pricePerKg), tier, weightKg }
  }
  return { unitPrice: round2(product.price) }
}

/** Lowest price a single unit can cost (first table, cheapest option combination). For "a partir de". */
export function startingPrice(
  product: PricedProduct & { sizeOptions?: string[]; weight?: string[]; lengthOptions?: string[] }
): number {
  if (!hasPriceTables(product)) return product.price
  const base = sortTiers(product.priceTiers)[0]
  let lowest = Infinity
  for (const size of product.sizeOptions ?? [])
    for (const weight of product.weight ?? [])
      for (const length of product.lengthOptions ?? []) {
        const kg = rollWeightKg({ size, weight, length })
        if (kg !== null) lowest = Math.min(lowest, round2(kg * base.pricePerKg))
      }
  return Number.isFinite(lowest) ? lowest : product.price
}

/** True when the product's prices depend on the options/quantity chosen. */
export function hasVariablePrice(
  product: PricedProduct & { sizeOptions?: string[]; weight?: string[]; lengthOptions?: string[] }
): boolean {
  if (!hasPriceTables(product)) return false
  const combos =
    (product.sizeOptions?.length ?? 0) * (product.lengthOptions?.length ?? 0) * (product.weight?.length ?? 0)
  return combos > 1 || (product.priceTiers?.length ?? 0) > 1
}

export interface PricedLine<T> {
  item: T
  unitPrice: number
  lineTotal: number
  tier?: PriceTier
  weightKg?: number
}

/**
 * Prices every cart line. The price table is chosen per product using the quantity of that product
 * across all of its lines (e.g. 6× 70cm + 4× 120cm = 10 units → Atacado for both lines).
 */
export function priceLines<T extends ChosenOptions & { id: string; quantity: number }>(
  items: T[],
  productOf: (item: T) => PricedProduct
): { lines: PricedLine<T>[]; total: number } {
  const quantityByProduct = new Map<string, number>()
  for (const item of items)
    quantityByProduct.set(item.id, (quantityByProduct.get(item.id) ?? 0) + item.quantity)

  const lines = items.map((item) => {
    const price = unitPrice(productOf(item), item, quantityByProduct.get(item.id) ?? item.quantity)
    return { item, ...price, lineTotal: round2(price.unitPrice * item.quantity) }
  })
  return { lines, total: round2(lines.reduce((sum, l) => sum + l.lineTotal, 0)) }
}

export function formatKg(kg: number): string {
  return `${kg.toLocaleString('pt-BR', { maximumFractionDigits: kg < 10 ? 2 : 1 })} kg`
}
