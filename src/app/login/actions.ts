'use server'

// Login/logout server actions. Wrong passwords wait 1s; the redirect target is limited to /admin paths.

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { SESSION_COOKIE, SESSION_MAX_AGE, createSessionToken, safeEqual } from '@/lib/auth'

export async function login(_prev: string | null, formData: FormData): Promise<string | null> {
  const password = String(formData.get('password') ?? '')
  const expected = process.env.ADMIN_PASSWORD

  if (!expected) return 'ADMIN_PASSWORD não está configurada no servidor.'

  if (!(await safeEqual(password, expected))) {
    // Small delay to slow down password guessing.
    await new Promise((resolve) => setTimeout(resolve, 1000))
    return 'Senha incorreta.'
  }

  const store = await cookies()
  store.set(SESSION_COOKIE, await createSessionToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_MAX_AGE
  })
  // Only ever redirect back into the admin area (no open redirects)
  const from = String(formData.get('from') ?? '')
  redirect(/^\/admin(\/[\w\-/]*)?$/.test(from) ? from : '/admin')
}

export async function logout(): Promise<void> {
  const store = await cookies()
  store.delete(SESSION_COOKIE)
  redirect('/')
}
