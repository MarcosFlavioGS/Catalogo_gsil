# Product images (Vercel Blob)

- Store: `catalogo-gsil-blob`, **public** access, region `iad1`. URLs look like
  `https://<id>.public.blob.vercel-storage.com/products/<name>-<random>.jpg`.
- Env var: `BLOB_READ_WRITE_TOKEN` (Production + Preview). Not set for Development, so uploads
  don't work on `npm run dev` unless you add it to `.env.local`.
- `next.config.ts` allows `*.public.blob.vercel-storage.com` in `images.remotePatterns`.
- Legacy seed images live in `public/products/` and are still valid URLs (`/products/...`).

## Upload flow

1. Admin picks photos in the gallery field (`src/app/admin/products/image-gallery-field.tsx`).
2. The browser resizes each to max 1600px, JPEG (phone photos of 5–10 MB become ~200–400 KB).
3. `upload()` from `@vercel/blob/client` asks `/api/upload` for a token. The route checks `isAdmin()`
   and allows only images up to 20 MB, with a random suffix.
4. The browser uploads **directly to Blob** (no 4.5 MB function body limit), gets the URL, and adds it
   to the form. Nothing is saved in the DB until the product form is submitted.

## Cleanup

- Removing a photo from a product and saving deletes the blob, **if no other product uses it**
  (`isImageInUse`).
- Deleting a product deletes its blobs the same way.
- Uploaded-but-unsaved photos are deleted with `discardUpload` when removed in the form or when the form is
  cancelled; if the tab is just closed they stay orphaned. They can be deleted in Vercel → Storage → Blob.
- Image URLs accepted by the server: Blob URLs from this store or local `/products/...` paths
  (`isAllowedImageUrl` in `src/lib/images.ts`).

Limit: `MAX_IMAGES = 8` per product (`src/lib/images.ts`). First photo = cover in the catalog.
