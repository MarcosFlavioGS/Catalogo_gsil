// Session helpers for server code: isAdmin() reads the cookie, requireAdmin() throws when logged out.
import 'server-only'
import { cookies } from 'next/headers'
import { SESSION_COOKIE, verifySessionToken } from '@/lib/auth'

export async function isAdmin(): Promise<boolean> {
  const store = await cookies()
  return verifySessionToken(store.get(SESSION_COOKIE)?.value)
}

export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) throw new Error('Não autorizado')
}
