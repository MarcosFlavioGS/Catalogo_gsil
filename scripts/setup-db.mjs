// Creates the products, site_settings and orders tables and imports the initial catalog (scripts/seed-products.json).
// Safe to run more than once: existing products are left untouched.
//
// Usage: npm run db:setup   (reads DATABASE_URL from .env.local)

import { readFile } from 'node:fs/promises'
import { neon } from '@neondatabase/serverless'

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL não encontrada. Rode "vercel env pull .env.local" antes.')
  process.exit(1)
}

const sql = neon(process.env.DATABASE_URL)

await sql`
  CREATE TABLE IF NOT EXISTS products (
    id             text PRIMARY KEY,
    name           text NOT NULL,
    description    text NOT NULL DEFAULT '',
    price          numeric(12, 2) NOT NULL DEFAULT 0,
    category       text NOT NULL DEFAULT '',
    image_url      text NOT NULL DEFAULT '',
    size_options   text[] NOT NULL DEFAULT '{}',
    weight         text[] NOT NULL DEFAULT '{}',
    length_options text[] NOT NULL DEFAULT '{}',
    created_at     timestamptz NOT NULL DEFAULT now(),
    updated_at     timestamptz NOT NULL DEFAULT now()
  )
`
// v2: photo gallery and price tables (additive, safe to re-run)
await sql`ALTER TABLE products ADD COLUMN IF NOT EXISTS images text[] NOT NULL DEFAULT '{}'`
await sql`ALTER TABLE products ADD COLUMN IF NOT EXISTS price_tiers jsonb NOT NULL DEFAULT '[]'`
// v3: tubete weight per width and discount per length (additive, safe to re-run)
await sql`ALTER TABLE products ADD COLUMN IF NOT EXISTS tube_weights jsonb NOT NULL DEFAULT '{}'`
await sql`ALTER TABLE products ADD COLUMN IF NOT EXISTS length_discounts jsonb NOT NULL DEFAULT '{}'`
await sql`UPDATE products SET images = ARRAY[image_url] WHERE cardinality(images) = 0 AND image_url <> ''`
console.log('Tabela "products" pronta.')

await sql`
  CREATE TABLE IF NOT EXISTS site_settings (
    id         text PRIMARY KEY,
    data       jsonb NOT NULL DEFAULT '{}',
    updated_at timestamptz NOT NULL DEFAULT now()
  )
`
console.log('Tabela "site_settings" pronta.')

await sql`
  CREATE TABLE IF NOT EXISTS orders (
    id         serial PRIMARY KEY,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    status     text NOT NULL DEFAULT 'novo',
    customer   jsonb NOT NULL,
    items      jsonb NOT NULL,
    total      numeric(12, 2) NOT NULL DEFAULT 0,
    admin_note text NOT NULL DEFAULT ''
  )
`
await sql`CREATE INDEX IF NOT EXISTS orders_status_created_idx ON orders (status, created_at DESC)`
console.log('Tabela "orders" pronta.')

const seed = JSON.parse(await readFile(new URL('./seed-products.json', import.meta.url), 'utf8'))
let inserted = 0
for (const [index, p] of seed.entries()) {
  // Stagger created_at so the original order is preserved in the catalog
  const createdAt = new Date(Date.UTC(2025, 0, 1) + index * 1000).toISOString()
  const rows = await sql`
    INSERT INTO products (id, name, description, price, category, image_url, size_options, weight, length_options, created_at)
    VALUES (${p.id}, ${p.name}, ${p.description}, ${p.price}, ${p.category}, ${p.imageUrl},
            ${p.sizeOptions ?? []}, ${p.weight ?? []}, ${p.lengthOptions ?? []}, ${createdAt})
    ON CONFLICT (id) DO NOTHING
    RETURNING id
  `
  inserted += rows.length
}
console.log(`${inserted} produto(s) importado(s), ${seed.length - inserted} já existiam.`)
