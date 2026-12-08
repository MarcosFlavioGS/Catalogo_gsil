# Status, pending items and ideas

_Last updated: 2026-12-08._

## Done (in production)

- Admin with password login; products CRUD with up to 8 photos (Vercel Blob).
- Price by weight: price tables by quantity, tubete per largura, discount per metragem, flexible
  option parsing; fixed price still supported.
- Cart persisted in the browser; checkout with razão social, CNPJ/CPF, Entrega/Retirada, CEP autofill.
- Orders saved in the DB + sent to WhatsApp; admin follow-up (status, notes).
- Editable site texts; visual redesign; MFDev developer credit in the footer.

## Waiting on the owner (data, not code)

- Configure each product in "by weight" mode: tables, tubete per largura, discounts.
- Remove the duplicated `100cm` from the largura list of the product that has it.

## Known issues / housekeeping

- 2 orphan test blobs (~200 KB) may remain in the Blob store; safe to delete in Vercel → Storage.
- `public/` still has create-next-app leftovers (`file.svg`, `globe.svg`, `next.svg`, `vercel.svg`,
  `window.svg`) and `logo.jpg:Zone.Identifier` (Windows metadata). Unused; can be removed.
- No automated tests in the repo (see [operations/development.md](operations/development.md#testing)).
- Only one database (production) — local dev writes to it.

## Ideas (not requested yet)

- Vitest unit tests for `pricing.ts` and `order-types.ts`.
- Freight estimate by CEP.
- Order notification by e-mail to the owner.
- Separate Neon branch for development.
- MFDev website URL in `src/config/site-credit.json` when it exists.
