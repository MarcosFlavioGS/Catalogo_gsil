# Authentication and security

## Model

One admin (the owner), one password. No users table.

- `ADMIN_PASSWORD` — the password typed at `/login`.
- `AUTH_SECRET` — ≥ 32 random chars (`openssl rand -base64 32`).
- Session cookie `gsil_admin` = `<expiry>.<signature>`, HMAC-SHA256 with key `AUTH_SECRET:ADMIN_PASSWORD`
  (Web Crypto, works in middleware and Node). Valid 30 days, `httpOnly`, `sameSite=lax`, `secure` in production.
- Because the password is part of the key, **changing `ADMIN_PASSWORD` (and redeploying) logs out every
  session**. Same for `AUTH_SECRET`.

Code: `src/lib/auth.ts` (sign/verify), `src/lib/session.ts` (`isAdmin`, `requireAdmin`),
`src/app/login/actions.ts`.

## What is protected, and where

| Layer | Check |
|---|---|
| `src/middleware.ts` | `/admin/:path*` → redirect to `/login?from=…` without a valid cookie |
| `src/app/admin/layout.tsx` | re-checks `isAdmin()` (defense in depth) |
| Every admin server action | checks the session first, returns `{ ok: false, unauthorized: true }` |
| `/api/upload` | `isAdmin()` before issuing a Blob token |

Server actions are reachable by POST from anywhere, so **every new admin action must check the session
itself** — the middleware does not cover them.

## Other protections

- Login: 1 s delay on a wrong password; constant-time comparison; post-login redirect only to `/admin…`
  paths (`/^\/admin(\/[\w\-/]*)?$/`) to avoid open redirects.
- Checkout: server recomputes prices; limits on lines (50) and quantity (100 000); honeypot field;
  all inputs trimmed and length-capped before being stored.
- Images: server only accepts Blob URLs from this store or local `/products/…` paths.
- Secrets live only in Vercel env vars and `.env.local` (git-ignored via `.env*`, except `.env.example`).

## Known accepted risks

- No rate limit on `/login` beyond the 1 s delay (single-tenant site, low value target).
- `npm audit` still lists issues in build tooling and in `zod` bundled by `@vercel/blob`; none reach
  runtime request handling.
