// Product images are either uploaded to our Vercel Blob store or are the original files in /public/products.

/** Photos per product */
export const MAX_IMAGES = 8

export function isBlobUrl(url: string): boolean {
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'https:' && parsed.hostname.endsWith('.public.blob.vercel-storage.com')
  } catch {
    return false
  }
}

export function isAllowedImageUrl(url: string): boolean {
  return isBlobUrl(url) || /^\/products\/[\w.\- ]+$/.test(url)
}
