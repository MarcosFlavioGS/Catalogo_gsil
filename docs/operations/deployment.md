# Deployment (Vercel)

- Project: `marcos-flavios-projects/catalogo-gsil` (Hobby plan), production URL
  https://catalogo-gsil.vercel.app. Function region `gru1`.
- Git integration: **every push to `main` deploys to production**; other branches get preview URLs
  (behind Vercel login — use `vercel curl <url>` or the browser while logged in).

## Environment variables

| Name | Set by | Environments |
|---|---|---|
| `DATABASE_URL` (+ other `PG*`/`NEON_*` vars) | Neon integration | all |
| `BLOB_READ_WRITE_TOKEN` | connecting the Blob store | Production, Preview |
| `ADMIN_PASSWORD` | manually | Production, Preview |
| `AUTH_SECRET` | manually (`openssl rand -base64 32`) | Production, Preview |

Changing a variable requires a **redeploy** to take effect (Deployments → ⋯ → Redeploy, or push).

## Setting it up from zero

1. Import the GitHub repo in Vercel (framework: Next.js, defaults).
2. Database: `vercel integration add neon --billing-plan free_v3 --meta region=gru1`
   (or Dashboard → Marketplace → Neon). It connects `DATABASE_URL` to the project.
3. Blob: Storage → Create → Blob, **public** access, connect to the project (adds `BLOB_READ_WRITE_TOKEN`).
4. Add `ADMIN_PASSWORD` and `AUTH_SECRET` in Settings → Environment Variables.
5. Locally: `vercel link`, `vercel env pull .env.local`, `npm run db:setup` (creates tables + seed).
6. Redeploy. Log in at `/login`.

## Schema changes in production

Run `npm run db:setup` (it reads `.env.local`, which points at the production DB after `env pull`)
**before** pushing code that reads new columns. The script is additive and safe to re-run.
See [data/database.md](../data/database.md).

## Release checklist

1. `npm run lint && npx tsc --noEmit && npm run build`
2. Work on a branch, then fast-forward `main` and push (that is the deploy).
3. Check https://catalogo-gsil.vercel.app (catalog, a product page, `/admin`).
4. If something breaks: Vercel → Deployments → previous one → "Promote to Production" (instant rollback).

## Free-tier limits to keep in mind

- Neon free: limited compute hours and storage (check current quotas in the Neon console); compute suspends when idle (first query after a
  pause is slower). The 5-minute cache keeps usage tiny.
- Blob (Hobby): storage and transfer quotas; photos are resized to ~200–400 KB before upload.
- Vercel Hobby is for non-commercial use per Vercel's terms; if the site becomes a revenue channel,
  consider Pro.
