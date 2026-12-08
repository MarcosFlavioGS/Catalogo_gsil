# CLAUDE.md

Guidance for Claude Code (and humans) working in this repo. Full docs: [`docs/README.md`](docs/README.md).

## What this is

Catalog + WhatsApp ordering site for GSil Papéis (paper rolls), with an admin for the owner (non-technical,
Portuguese speaker). Production: https://catalogo-gsil.vercel.app — **every push to `main` deploys**.

## Commands

```bash
npm run dev        # dev server (Turbopack), localhost:3000
npm run build      # production build
npm run lint       # ESLint
npx tsc --noEmit   # type check
npm run db:setup   # create/migrate tables + seed (idempotent, reads .env.local)
```

No test runner in the repo; features were verified with Playwright scripts against `npm run build && npm start`
(see `docs/operations/development.md`).

## Architecture in one screen

- **Next.js 15.5 App Router**, React 19, TS, Tailwind + shadcn/ui (`new-york`), Zustand (cart, persisted).
- **Neon Postgres** (`@neondatabase/serverless`, plain tagged-template SQL): `products`, `site_settings`
  (one row `main`), `orders` (customer/items as JSONB). Schema + additive migrations: `scripts/setup-db.mjs`.
- **Reads are cached** with `unstable_cache` (tags `products`, `settings`, 5 min). Admin actions call
  `revalidateTag` + `revalidatePath('/', 'layout')`. Direct SQL edits need `rm -rf .next/cache` locally.
- **Vercel Blob** (public) for photos; browser uploads directly with a token from `/api/upload`.
- **Auth:** single `ADMIN_PASSWORD`; HMAC cookie `gsil_admin` (`src/lib/auth.ts`). Middleware guards
  `/admin/*`, but **every server action must call `isAdmin()` itself**.
- **Pricing** (`src/lib/pricing.ts`, pure, client + server): `(paper kg + tubete kg) × R$/kg of the table
  chosen by total quantity × (1 − metragem discount %)`. Checkout recomputes prices on the server.
- **Checkout** saves the order (`placeOrder`) then opens WhatsApp with the message (`src/lib/whatsapp.ts`).
- **Site texts** editable in Admin → Textos do site (`src/lib/site-settings.ts`).
- **Footer developer credit** (MFDev) configured in `src/config/site-credit.json`.

Key paths: `src/app/admin/*` (admin UI + actions), `src/app/checkout/*`, `src/app/products/[id]/*`,
`src/lib/*` (db, orders, settings, pricing, whatsapp, auth), `src/components/*`.

## Rules of thumb

- `.env.local` = **production DB**. Never modify the owner's real products in tests; create temporary
  ones (ids like `teste-…`) via SQL and delete them (and their blobs) afterwards.
- Schema changes: additive only, add to `setup-db.mjs`, run `npm run db:setup` before deploying.
- `'use server'` files export only async functions; constants go in `src/lib/*`.
- Server-only modules import `server-only`.
- Keep Next ≥ 15.5.29 (security fixes).
- UI copy in pt-BR; code/comments in English. Each file starts with a short header comment.
- Keep DB usage minimal (free tier): cache public reads, no polling.

## Style

- Prettier: no semicolons, single quotes, width 110, no trailing commas, one JSX attribute per line.
  Format only touched files (formatting all of `src` rewrites shadcn files).
- Path alias `@/*` → `src/*`. Server Components by default; `'use client'` only when needed.
