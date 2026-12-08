// Products in Neon Postgres: row mapping, cached reads (tag "products", 5 min) and writes.
// Schema and migrations: scripts/setup-db.mjs. See docs/data/database.md.
import 'server-only'
import { neon } from '@neondatabase/serverless'
import { unstable_cache } from 'next/cache'
import { Product } from '@/types/product'
import { PriceTier, sortTiers } from '@/lib/pricing'

export const PRODUCTS_CACHE_TAG = 'products'

function sql() {
  const url = process.env.DATABASE_URL
  if (!url) throw new Error('DATABASE_URL não configurada')
  return neon(url)
}

interface ProductRow {
  id: string
  name: string
  description: string
  price: string | number
  category: string
  image_url: string
  images: string[] | null
  price_tiers: PriceTier[] | null
  tube_weights: Record<string, number> | null
  length_discounts: Record<string, number> | null
  size_options: string[] | null
  weight: string[] | null
  length_options: string[] | null
}

function toProduct(row: ProductRow): Product {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    price: Number(row.price),
    category: row.category,
    imageUrl: row.images?.[0] ?? row.image_url,
    images: row.images?.length ? row.images : row.image_url ? [row.image_url] : [],
    priceTiers: sortTiers(row.price_tiers ?? []),
    tubeWeights: row.tube_weights ?? {},
    lengthDiscounts: row.length_discounts ?? {},
    sizeOptions: row.size_options ?? [],
    weight: row.weight ?? [],
    lengthOptions: row.length_options ?? []
  }
}

async function fetchAllProducts(): Promise<Product[]> {
  const rows = (await sql()`SELECT * FROM products ORDER BY created_at ASC`) as ProductRow[]
  return rows.map(toProduct)
}

// Cached across requests; invalidated with revalidateTag(PRODUCTS_CACHE_TAG) after every change.
// This keeps public pages fast and avoids waking the database on every visit.
// The 5-minute revalidate is a safety net for changes made outside the app (seeding, Neon console).
export const getProducts = unstable_cache(fetchAllProducts, ['products-all'], {
  tags: [PRODUCTS_CACHE_TAG],
  revalidate: 300
})

export async function getProduct(id: string): Promise<Product | null> {
  const products = await getProducts()
  return products.find((p) => p.id === id) ?? null
}

export type ProductInput = Omit<Product, 'id' | 'imageUrl'>

export async function insertProduct(id: string, p: ProductInput): Promise<void> {
  await sql()`
    INSERT INTO products (id, name, description, price, category, image_url, images, price_tiers, tube_weights, length_discounts, size_options, weight, length_options)
    VALUES (${id}, ${p.name}, ${p.description}, ${p.price}, ${p.category}, ${p.images[0] ?? ''}, ${p.images},
            ${JSON.stringify(p.priceTiers)}::jsonb, ${JSON.stringify(p.tubeWeights)}::jsonb,
            ${JSON.stringify(p.lengthDiscounts)}::jsonb,
            ${p.sizeOptions ?? []}, ${p.weight ?? []}, ${p.lengthOptions ?? []})
  `
}

export async function updateProductRow(id: string, p: ProductInput): Promise<void> {
  await sql()`
    UPDATE products SET
      name = ${p.name},
      description = ${p.description},
      price = ${p.price},
      category = ${p.category},
      image_url = ${p.images[0] ?? ''},
      images = ${p.images},
      price_tiers = ${JSON.stringify(p.priceTiers)}::jsonb,
      tube_weights = ${JSON.stringify(p.tubeWeights)}::jsonb,
      length_discounts = ${JSON.stringify(p.lengthDiscounts)}::jsonb,
      size_options = ${p.sizeOptions ?? []},
      weight = ${p.weight ?? []},
      length_options = ${p.lengthOptions ?? []},
      updated_at = now()
    WHERE id = ${id}
  `
}

export async function deleteProductRow(id: string): Promise<Product | null> {
  const rows = (await sql()`DELETE FROM products WHERE id = ${id} RETURNING *`) as ProductRow[]
  return rows[0] ? toProduct(rows[0]) : null
}

export async function findProductUncached(id: string): Promise<Product | null> {
  const rows = (await sql()`SELECT * FROM products WHERE id = ${id}`) as ProductRow[]
  return rows[0] ? toProduct(rows[0]) : null
}

export async function isImageInUse(url: string): Promise<boolean> {
  const rows = await sql()`SELECT 1 FROM products WHERE ${url} = ANY(images) OR image_url = ${url} LIMIT 1`
  return rows.length > 0
}

export async function getCategories(): Promise<string[]> {
  const products = await getProducts()
  return [...new Set(products.map((p) => p.category))].sort((a, b) => a.localeCompare(b, 'pt-BR'))
}
