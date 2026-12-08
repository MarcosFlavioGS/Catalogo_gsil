# GSil Papéis — Catálogo online

Online catalog for GSil Papéis (paper rolls). Customers browse products, pick largura / gramatura /
metragem, build a cart and send the order over WhatsApp. The owner manages products, photos, prices,
site texts and incoming orders in `/admin`.

**Live:** https://catalogo-gsil.vercel.app

## Stack

Next.js 15 (App Router) · React 19 · TypeScript · Tailwind + shadcn/ui · Zustand ·
Neon Postgres · Vercel Blob · hosted on Vercel (free tier).

## Quick start

```bash
npm install
vercel link && vercel env pull .env.local   # DATABASE_URL, BLOB token, ADMIN_PASSWORD, AUTH_SECRET
npm run db:setup                            # create/migrate tables + seed (idempotent)
npm run dev                                 # http://localhost:3000
```

⚠️ `.env.local` points to the **production** database. See
[docs/operations/development.md](docs/operations/development.md).

## Documentation

Everything lives in [`docs/`](docs/README.md):

- [Architecture](docs/architecture/overview.md)
- Data: [database](docs/data/database.md) · [images](docs/data/images.md)
- Features: [pricing](docs/features/pricing.md) · [cart, checkout & orders](docs/features/orders-checkout.md) ·
  [site texts & footer credit](docs/features/site-texts-and-credit.md)
- [Security / auth](docs/security/auth.md)
- Operations: [deployment](docs/operations/deployment.md) · [development & testing](docs/operations/development.md)
- [Guia do administrador (pt-BR)](docs/guia-do-admin/README.md) — for the store owner
- [Status & roadmap](docs/roadmap.md)

---

Desenvolvido por **MFDev**.
