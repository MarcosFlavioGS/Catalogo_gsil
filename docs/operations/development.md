# Development

## Run locally

```bash
npm install
vercel link                 # once, choose marcos-flavios-projects/catalogo-gsil
vercel env pull .env.local  # DATABASE_URL etc. (Development env)
npm run dev                 # http://localhost:3000
```

Notes:
- `.env.local` from `env pull` points to the **production database** (there is only one Neon DB).
  Anything you create locally is live. Use test products with obvious ids (e.g. `teste-…`) and delete
  them afterwards; **never edit the owner's real products in tests**.
- `BLOB_READ_WRITE_TOKEN` isn't in Development; add it to `.env.local` manually to test uploads.
- `ADMIN_PASSWORD` / `AUTH_SECRET` must be in `.env.local` to log in locally.
- Cache gotcha: after editing data directly in SQL, `rm -rf .next/cache` (or wait 5 min).

## Commands

| Command | Does |
|---|---|
| `npm run dev` | dev server (Turbopack) |
| `npm run build` / `npm start` | production build / serve it |
| `npm run lint` | ESLint (next config) |
| `npx tsc --noEmit` | type check |
| `npm run db:setup` | create/migrate tables, seed products (uses `.env.local`) |

## Conventions

- Prettier: no semicolons, single quotes, width 110, no trailing commas, one JSX attribute per line.
  Format only the files you touched (`npx prettier --write <files>`); running it on all of `src` reformats
  unrelated shadcn files.
- Server Components by default; `'use client'` only for interactivity.
- Server-only modules import `server-only`. `'use server'` files may export only async functions
  (put constants in `src/lib/*`).
- UI text is Portuguese (pt-BR); code and comments are English.
- Money: parse with `parsePrice`/`parseLocaleNumber`, display with `formatPrice` (BRL).
- Each file starts with a short header comment saying what it is for.

## Testing

There is no unit-test runner in the repo. Features were verified end to end with Playwright
(`playwright-core` + system Chromium) scripts kept outside the repo, against a local production build
(`npm run build && PORT=3999 npm start`). They covered: login, product CRUD, gallery upload, price tables,
tubete and discounts, cart persistence, checkout with Entrega + CEP autofill, order in admin, site texts,
footer credit. External calls (`wa.me`, ViaCEP) were stubbed with `page.route`.

Tips if you write more:
- Insert temporary products via SQL with ids like `teste-tara`, delete them (and their blobs) at the end.
- R$ values contain a non-breaking space (`R$ 50,00`); normalize before comparing.
- Kill the server with `fuser -k 3999/tcp` (not `pkill -f`).

A good first step toward automated tests: unit tests for `src/lib/pricing.ts` and
`src/lib/order-types.ts` (pure functions) with Vitest.
