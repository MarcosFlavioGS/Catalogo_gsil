// Product (as stored/served) and ProductCart (one cart line with the chosen options).
import type { PriceTier } from '@/lib/pricing'

export interface Product {
  id: string
  name: string
  description: string
  /** Fixed unit price. Used when the product has no price tables (and as a fallback). */
  price: number
  /** Price tables (Varejo, Atacado…) — when present, price = roll weight × R$/kg. See lib/pricing.ts */
  priceTiers: PriceTier[]
  /** Tubete weight in kg per width option, added to the roll weight ("70cm" → 0.14) */
  tubeWeights: Record<string, number>
  /** Discount % per length option, applied on top of the price table ("300mtrs" → 5) */
  lengthDiscounts: Record<string, number>
  category: string
  /** Cover image (always `images[0]`) */
  imageUrl: string
  /** All product photos, cover first */
  images: string[]
  sizeOptions?: string[]
  weight?: string[]
  lengthOptions?: string[]
}

/** One cart line: a product with the chosen options. Prices are recomputed from `price`/`priceTiers`. */
export type ProductCart = Omit<Product, 'sizeOptions' | 'weight' | 'lengthOptions' | 'images'> & {
  size: string
  weight: string
  length: string
  quantity: number
}
