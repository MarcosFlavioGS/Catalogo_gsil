// Product pricing. Pure functions, used by the browser (product page, cart, admin preview) and by the
// server (checkout recomputes everything, so prices sent by the browser are never trusted).
//
// Two modes per product:
//   • fixed price — `product.price` per unit (when the product has no price tables)
//   • by weight   — for each roll:
//       paper (kg)   = largura (m) × metragem (m) × gramatura (g/m²) ÷ 1000
//       tubete (kg)  = tube weight typed by the admin for that largura (0 if not set)
//       price        = (paper + tubete) × R$/kg of the active table × (1 − discount % of that metragem)
//     The active table is the one with the highest "a partir de" quantity the customer reached, counting
//     every size of that product in the cart. The metragem discount applies on top of any table; a negative
//     discount is a surcharge (−10 → 10% more expensive).

/** Price tables per product */
export const MAX_TIERS = 6
/** Highest discount accepted per metragem */
export const MAX_LENGTH_DISCOUNT = 90
/** Highest surcharge accepted per metragem (typed as a negative discount, e.g. −10) */
export const MAX_LENGTH_SURCHARGE = 100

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
  /** Tube (tubete) weight in kg, keyed by the width option text ("70cm" → 0.14) */
  tubeWeights?: Record<string, number>
  /** Discount in %, keyed by the length option text ("300mtrs" → 5). Negative = surcharge ("50mtrs" → -10) */
  lengthDiscounts?: Record<string, number>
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
  /** Total roll weight, paper + tubete */
  weightKg?: number
  paperKg?: number
  tubeKg?: number
  /** Metragem discount applied, in % (negative = surcharge) */
  discountPct?: number
}

const round2 = (n: number) => Math.round(n * 100) / 100

/** "91,4" → 91.4 · "1.000" → 1000 · "1.5" → 1.5 · "0,15" → 0.15 */
export function parseLocaleNumber(raw: string): number | null {
  let value = String(raw ?? '').trim()
  if (!value) return null
  if (value.includes(',')) value = value.replace(/\./g, '').replace(',', '.')
  else if (/^\d{1,3}(\.\d{3})+$/.test(value)) value = value.replace(/\./g, '')
  const n = Number(value)
  return Number.isFinite(n) && n >= 0 ? n : null
}

/** Like parseLocaleNumber but accepts a leading minus ("-10", "−2,5"). */
export function parseSignedNumber(raw: string): number | null {
  const value = String(raw ?? '').trim()
  const negative = /^[-−–]/.test(value)
  const n = parseLocaleNumber(negative ? value.slice(1) : value)
  return n === null ? null : negative ? -n : n
}

const METER_UNITS = /^(m|mt|mts|mtr|mtrs|metro|metros)$/
const CM_UNITS = /^(cm|cms|centimetros|centímetros)$/

function parseMeasure(text: string, defaultUnit: 'cm' | 'm'): number | null {
  const match = String(text ?? '')
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/\.$/, '')
    .match(/^([\d.,]+)([a-zçí]*)$/)
  if (!match) return null
  const n = parseLocaleNumber(match[1])
  if (!n) return null
  const unit = match[2] || defaultUnit
  if (unit === 'mm') return n / 1000
  if (CM_UNITS.test(unit)) return n / 100
  if (METER_UNITS.test(unit)) return n
  return null
}

/** Width option → meters. "70cm" · "91,4cm" · "1,20m" · "600mm" · "70" (cm assumed) */
export function parseWidthMeters(text: string): number | null {
  return parseMeasure(text, 'cm')
}

/** Length option → meters. "100m" · "100mts" · "100mtrs" · "1.000 metros" · "250" (m assumed) */
export function parseLengthMeters(text: string): number | null {
  return parseMeasure(text, 'm')
}

/** Grammage option → g/m². "20g/m²" · "20 g" · "20gr" · "20grs/m2" · "20 gramas" · "20" → 20 */
export function parseGrammage(text: string): number | null {
  const match = String(text ?? '')
    .toLowerCase()
    .replace(/\s+/g, '')
    .match(/^([\d.,]+)(g|gr|grs|grm|gramas|gsm)?(\/?m(²|2))?$/)
  const n = match ? parseLocaleNumber(match[1]) : null
  return n ? n : null
}

/** Paper weight of one roll in kg, or null when an option is missing or can't be read. */
export function rollWeightKg(options: ChosenOptions): number | null {
  const width = parseWidthMeters(options.size ?? '')
  const length = parseLengthMeters(options.length ?? '')
  const grammage = parseGrammage(options.weight ?? '')
  if (width === null || length === null || grammage === null) return null
  return (width * length * grammage) / 1000
}

/** Looks up a value keyed by option text, tolerant to case and spaces ("100 Mtrs" finds "100mtrs"). */
function byOption(map: Record<string, number> | undefined, option: string | undefined): number {
  if (!map || !option) return 0
  if (option in map) return map[option] ?? 0
  const key = option.toLowerCase().replace(/\s+/g, '')
  for (const [k, v] of Object.entries(map)) if (k.toLowerCase().replace(/\s+/g, '') === key) return v ?? 0
  return 0
}

export function tubeWeightKg(product: PricedProduct, size: string | undefined): number {
  return byOption(product.tubeWeights, size)
}

export function lengthDiscountPct(product: PricedProduct, length: string | undefined): number {
  return Math.max(
    -MAX_LENGTH_SURCHARGE,
    Math.min(MAX_LENGTH_DISCOUNT, byOption(product.lengthDiscounts, length))
  )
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

/** Price of one roll with these options under a given table, or null if the options can't be read. */
export function priceWithTier(
  product: PricedProduct,
  options: ChosenOptions,
  tier: PriceTier
): UnitPrice | null {
  const paperKg = rollWeightKg(options)
  if (paperKg === null) return null
  const tubeKg = tubeWeightKg(product, options.size)
  const weightKg = paperKg + tubeKg
  const discountPct = lengthDiscountPct(product, options.length)
  return {
    unitPrice: round2(weightKg * tier.pricePerKg * (1 - discountPct / 100)),
    tier,
    weightKg,
    paperKg,
    tubeKg,
    discountPct
  }
}

/** Unit price for the chosen options, given how many units of this product are being bought in total. */
export function unitPrice(product: PricedProduct, options: ChosenOptions, totalQuantity: number): UnitPrice {
  if (hasPriceTables(product)) {
    const tier = tierForQuantity(product.priceTiers, Math.max(1, totalQuantity))
    const priced = tier && priceWithTier(product, options, tier)
    if (priced) return priced
  }
  return { unitPrice: round2(product.price) }
}

type ProductWithOptions = PricedProduct & {
  sizeOptions?: string[]
  weight?: string[]
  lengthOptions?: string[]
}

/** Lowest price a single unit can cost (first table, cheapest option combination). For "a partir de". */
export function startingPrice(product: ProductWithOptions): number {
  if (!hasPriceTables(product)) return product.price
  const base = sortTiers(product.priceTiers)[0]
  let lowest = Infinity
  for (const size of product.sizeOptions ?? [])
    for (const weight of product.weight ?? [])
      for (const length of product.lengthOptions ?? []) {
        const priced = priceWithTier(product, { size, weight, length }, base)
        if (priced) lowest = Math.min(lowest, priced.unitPrice)
      }
  return Number.isFinite(lowest) ? lowest : product.price
}

/** True when the product's prices depend on the options/quantity chosen. */
export function hasVariablePrice(product: ProductWithOptions): boolean {
  if (!hasPriceTables(product)) return false
  const combos =
    (product.sizeOptions?.length ?? 0) * (product.lengthOptions?.length ?? 0) * (product.weight?.length ?? 0)
  return combos > 1 || (product.priceTiers?.length ?? 0) > 1
}

export interface PricedLine<T> extends UnitPrice {
  item: T
  lineTotal: number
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
  return `${kg.toLocaleString('pt-BR', { maximumFractionDigits: kg < 10 ? 3 : 1 })} kg`
}

/** "0.05" → "5%" · "2.5" → "2,5%" */
export function formatPct(pct: number): string {
  return `${pct.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`
}

/** Metragem adjustment for the admin: 5 → "−5%" (discount) · -10 → "+10%" (surcharge) */
export function formatAdjustment(discountPct: number): string {
  return `${discountPct > 0 ? '−' : '+'}${formatPct(Math.abs(discountPct))}`
}

/** Option values that appear more than once (case and spaces ignored), e.g. "100cm" typed twice. */
export function duplicateOptions(options: string[]): string[] {
  const seen = new Map<string, string>()
  const dupes = new Set<string>()
  for (const o of options) {
    const key = o.toLowerCase().replace(/\s+/g, '')
    if (seen.has(key)) dupes.add(seen.get(key)!)
    else seen.set(key, o)
  }
  return [...dupes]
}
