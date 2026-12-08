# Database (Neon Postgres)

Provisioned through the Vercel Marketplace (Neon, free plan, region `gru1`). The integration injects
`DATABASE_URL` into the Vercel project. Access is via `@neondatabase/serverless` (`neon(url)` → tagged
template; rows come back as plain objects).

## Schema

Source of truth: [`scripts/setup-db.mjs`](../../scripts/setup-db.mjs).

### `products`

| Column | Type | Meaning |
|---|---|---|
| `id` | text PK | random UUID for products created in the admin; the seed products have slugs |
| `name`, `description`, `category` | text | |
| `price` | numeric(12,2) | fixed price, or the computed "a partir de" price for weight-priced products |
| `image_url` | text | legacy single image (kept in sync with `images[0]` for old data) |
| `images` | text[] | photo URLs, cover first (max 8) |
| `size_options` | text[] | larguras, e.g. `{"50cm","70cm"}` |
| `weight` | text[] | gramaturas, e.g. `{"20g/m²"}` |
| `length_options` | text[] | metragens, e.g. `{"100mtrs","200mtrs"}` |
| `price_tiers` | jsonb | `[{"name":"Varejo","pricePerKg":30,"minQuantity":1}, …]`, empty = fixed price |
| `tube_weights` | jsonb | `{"50cm":0.12,"70cm":0.15}` kg of tubete per largura |
| `length_discounts` | jsonb | `{"200mtrs":5,"300mtrs":8}` % per metragem |
| `created_at`, `updated_at` | timestamptz | catalog is ordered by `created_at` |

Option keys in `tube_weights` / `length_discounts` are the exact option text; lookups ignore case and spaces.

### `site_settings`

One row (`id = 'main'`), `data jsonb` with the editable texts (see
[features/site-texts-and-credit.md](../features/site-texts-and-credit.md)). Missing keys fall back to the
defaults in `src/lib/site-settings.ts`.

### `orders`

| Column | Type | Meaning |
|---|---|---|
| `id` | serial PK | shown as "Pedido #12" |
| `status` | text | `novo` · `em_contato` · `fechado` · `cancelado` |
| `customer` | jsonb | `OrderCustomer` (name, phone, email, company, document, delivery, address, notes) |
| `items` | jsonb | snapshot of each line: name, options, quantity, unit price, table, kg, tubete, discount |
| `total` | numeric(12,2) | |
| `admin_note` | text | internal note typed in the admin |
| `created_at`, `updated_at` | timestamptz | |

Index: `(status, created_at DESC)` for the admin filter.

## Migrations

There is no migration tool. `setup-db.mjs` is **idempotent**: `CREATE TABLE IF NOT EXISTS` +
`ALTER TABLE … ADD COLUMN IF NOT EXISTS` + seed with `ON CONFLICT DO NOTHING`. To change the schema:

1. Add an additive statement to `setup-db.mjs` (never drop/rename in place).
2. Run `npm run db:setup` against production **before** deploying code that needs the column
   (`.env.local` must hold the production `DATABASE_URL`; see [deployment](../operations/deployment.md)).
3. Map the new column in `ProductRow`/`toProduct` (`src/lib/db.ts`).

All migrations up to v3 (`tube_weights`, `length_discounts`) have been applied in production.

## Caching

| Data | Cache | Invalidated by |
|---|---|---|
| Product list / product | `unstable_cache`, tag `products`, `revalidate: 300` | product create/update/delete actions |
| Site settings | `unstable_cache`, tag `settings`, `revalidate: 300` | settings save action |
| Orders | not cached (admin only) | — |

Admin writes call `revalidateTag(...)` and `revalidatePath('/', 'layout')`. Writes made **directly in SQL**
(e.g. from a console) are not seen for up to 5 minutes; locally, `rm -rf .next/cache` clears it.

`findProductUncached` is used where freshness matters (admin update, to compare old vs new photos).
Checkout prices with the cached `getProducts()`: a price change can take effect at checkout only after the
admin save revalidates the tag (immediately in practice).

## Keeping it cheap (free tier)

- Public traffic hits the cache, not Neon.
- One insert per order; listing orders is paginated (30) with a single count query.
- No polling, no cron, no analytics in the DB.
