# Architecture

## Stack

| Layer | Choice | Notes |
|---|---|---|
| Framework | Next.js 15.5 (App Router), React 19.1, TypeScript | Keep Next ≥ 15.5.29: older 15.x had the server-action RCE (CVE-2025-55182) and middleware bypass (CVE-2025-29927) |
| UI | Tailwind 3 + shadcn/ui (`new-york`, neutral), lucide icons, sonner toasts | Palette tokens in `src/app/globals.css` |
| Client state | Zustand with `persist` (cart only) | `src/app/store.ts` |
| Database | Neon Postgres via `@neondatabase/serverless` (HTTP, tagged-template SQL) | `src/lib/db.ts`, `src/lib/orders.ts`, `src/lib/settings.ts` |
| Files | Vercel Blob v2, public store, client uploads | `src/app/api/upload/route.ts` |
| Auth | Own HMAC cookie (Web Crypto), no library | `src/lib/auth.ts` |

## Folder map

```
src/
  app/                      routes (App Router)
    page.tsx                "/" → renders the catalog
    catalog/                public catalog + client search/filter
    products/[id]/          product page (server loader + client detail)
    cart/  checkout/        cart, checkout form, placeOrder action, validation
    about/  contact/        institutional pages (texts from site settings)
    login/                  admin login + login/logout actions
    admin/                  products list, product form, orders, site texts (all behind auth)
    api/upload/route.ts     issues Blob upload tokens (admin only)
    store.ts                cart store
    layout.tsx              root layout: settings provider, cart hydrator, toaster
  components/               shared UI (site-shell, product-card, option-chips, quantity-stepper, whatsapp…)
    ui/                     shadcn primitives + header/footer
  config/site-credit.*      developer credit shown in the footer
  lib/                      server + shared logic (see below)
  middleware.ts             redirects /admin/* to /login when logged out
  types/product.ts          Product / ProductCart
scripts/setup-db.mjs        create tables, run additive migrations, seed products
scripts/seed-products.json  initial 6 products
public/                     logos, legacy product images (public/products/)
```

### `src/lib` at a glance

| File | Runs on | Purpose |
|---|---|---|
| `pricing.ts` | both | Option parsing (largura/metragem/gramatura), price tables, tubete, discounts. **Pure.** |
| `whatsapp.ts` | both | `wa.me` links, cart pricing (`priceCart`), the order message text |
| `order-types.ts` | both | Order/customer types, status labels, CPF/CNPJ check, address formatting |
| `site-settings.ts` | both | `SiteSettings` type, defaults, form field list, phone normalization |
| `format.ts`, `phone.ts`, `images.ts`, `utils.ts` | both | BRL/price parsing, phone display, image URL rules, `cn()` |
| `db.ts` | server | Products CRUD + cached reads |
| `orders.ts` | server | Orders insert/list/update/delete |
| `settings.ts` | server | Site texts read (cached) / save |
| `auth.ts`, `session.ts` | server (auth also in middleware) | Session token sign/verify, `isAdmin()` / `requireAdmin()` |

Files marked "server" import `server-only`, so importing them from a client component fails the build.

## Request flow

**Public page** (`/`, `/catalog`, `/products/[id]`, `/about`, `/contact`)
→ server component (`force-dynamic`) → `getProducts()` / `getSettings()` (cached 5 min, tagged)
→ Neon only on a cache miss → HTML. Client components handle options, cart and search.

**Admin change** (product, texts, order status)
→ server action → `requireAdmin` check → validate → SQL write
→ `revalidateTag('products'|'settings')` + `revalidatePath('/', 'layout')` → next request sees new data.

**Checkout**
→ `placeOrder` action → validate customer → reload products from DB → recompute prices → insert order
→ return priced lines → browser builds the WhatsApp message and sends the already-open window to `wa.me`.

## Design decisions (and why)

- **No ORM, no API layer.** Three small tables; tagged-template SQL is enough and keeps cold starts small.
- **Cache everything public.** The Neon free plan suspends idle compute and limits compute hours; the cache
  means a burst of visitors costs ~one query per 5 minutes per tag.
- **Prices computed from rules, not a price grid.** The owner thinks in R$/kg; a grid of every
  largura × gramatura × metragem × table would be hundreds of cells to maintain.
- **Orders are one row with JSONB** (customer + items snapshot). No joins, and an order stays correct even
  if the product is edited or deleted later.
- **WhatsApp stays the channel.** The DB record is for follow-up; the sale still happens in the chat.
- **Single password admin.** Only one user (the owner). Changing `ADMIN_PASSWORD` logs everyone out.
