// Single-admin session: a cookie holding "<expiry>.<HMAC(expiry)>" signed with AUTH_SECRET + ADMIN_PASSWORD.
// Uses Web Crypto only, so it runs both in middleware (edge) and in server actions/routes (node).

export const SESSION_COOKIE = 'gsil_admin'
export const SESSION_MAX_AGE = 60 * 60 * 24 * 30 // 30 days

const encoder = new TextEncoder()

function getSecret(): string {
  const secret = process.env.AUTH_SECRET
  if (!secret || secret.length < 32)
    throw new Error('AUTH_SECRET ausente ou muito curta (mínimo 32 caracteres)')
  // The password is part of the signing key, so changing ADMIN_PASSWORD logs out every existing session.
  return `${secret}:${process.env.ADMIN_PASSWORD ?? ''}`
}

async function getKey(): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    encoder.encode(getSecret()),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  )
}

function toBase64Url(bytes: ArrayBuffer): string {
  return btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')
}

function fromBase64Url(value: string): Uint8Array<ArrayBuffer> {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/')
  const binary = atob(base64 + '='.repeat((4 - (base64.length % 4)) % 4))
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes
}

export async function createSessionToken(): Promise<string> {
  const expiresAt = String(Date.now() + SESSION_MAX_AGE * 1000)
  const signature = await crypto.subtle.sign('HMAC', await getKey(), encoder.encode(expiresAt))
  return `${expiresAt}.${toBase64Url(signature)}`
}

export async function verifySessionToken(token: string | undefined): Promise<boolean> {
  if (!token) return false
  const [expiresAt, signature] = token.split('.')
  if (!expiresAt || !signature || Number(expiresAt) < Date.now()) return false
  try {
    return await crypto.subtle.verify(
      'HMAC',
      await getKey(),
      fromBase64Url(signature),
      encoder.encode(expiresAt)
    )
  } catch {
    return false
  }
}

// Compares two strings without leaking where they differ (hash both, then constant-time compare digests).
export async function safeEqual(a: string, b: string): Promise<boolean> {
  const [ha, hb] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(a)),
    crypto.subtle.digest('SHA-256', encoder.encode(b))
  ])
  const va = new Uint8Array(ha)
  const vb = new Uint8Array(hb)
  let diff = 0
  for (let i = 0; i < va.length; i++) diff |= va[i] ^ vb[i]
  return diff === 0
}
