# GSil Papéis — Catálogo: documentation

Online catalog for **GSil Papéis** (paper rolls / bobinas). Customers browse products, build a cart and
send the order over WhatsApp; the owner manages products, photos, prices, site texts and orders in `/admin`.

- **Production:** https://catalogo-gsil.vercel.app (admin: `/admin`, login with `ADMIN_PASSWORD`)
- **Hosting:** Vercel Hobby (free), project `marcos-flavios-projects/catalogo-gsil`, functions in `gru1` (São Paulo)
- **Data:** Neon Postgres (Vercel Marketplace, free plan) + Vercel Blob (public store `catalogo-gsil-blob`)

## Where to read

| I want to… | Read |
|---|---|
| Understand how the app is put together | [architecture/overview.md](architecture/overview.md) |
| See the tables, migrations and caching | [data/database.md](data/database.md) |
| Know how photos are uploaded and stored | [data/images.md](data/images.md) |
| Understand how a price is calculated | [features/pricing.md](features/pricing.md) |
| Follow an order from cart to WhatsApp to admin | [features/orders-checkout.md](features/orders-checkout.md) |
| Change site texts or the developer credit in the footer | [features/site-texts-and-credit.md](features/site-texts-and-credit.md) |
| Understand login and what is protected | [security/auth.md](security/auth.md) |
| Deploy, set env vars, run migrations | [operations/deployment.md](operations/deployment.md) |
| Run locally, code conventions, how things were tested | [operations/development.md](operations/development.md) |
| Teach the owner how to use the admin (pt-BR) | [guia-do-admin/README.md](guia-do-admin/README.md) |
| See what is pending / known issues | [roadmap.md](roadmap.md) |

## Five-minute mental model

1. **Everything is one Next.js 15 app** (App Router). No separate backend: server components read the DB,
   server actions write to it.
2. **Products, site texts and orders live in Postgres** (3 tables). Reads go through `unstable_cache`
   (tags `products` / `settings`, 5 min) so the free DB is rarely hit; every admin change revalidates.
3. **Photos go straight from the browser to Vercel Blob**; the DB only stores their URLs.
4. **Prices are computed, not stored per option**: `(paper kg + tubete kg) × R$/kg of the active table ×
   (1 − metragem discount)`. Same pure code (`src/lib/pricing.ts`) runs in the browser and on the server.
5. **Checkout saves the order, then opens WhatsApp** with the full message. The server recomputes prices;
   the browser is never trusted.
6. **One admin, one password** (`ADMIN_PASSWORD`), HMAC-signed cookie, 30 days.
