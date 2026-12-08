'use server'

// Server action that saves the editable site texts (Admin → Textos do site). Validates the WhatsApp
// number (55 + DDD + number) and returns the normalized values.

import { revalidatePath, revalidateTag } from 'next/cache'
import { isAdmin } from '@/lib/session'
import { SETTINGS_CACHE_TAG, saveSettings } from '@/lib/settings'
import { SETTINGS_FIELDS, SiteSettings, normalizePhone } from '@/lib/site-settings'

export type SettingsResult =
  | { ok: true; settings: SiteSettings }
  | { ok: false; error: string; unauthorized?: boolean }

const MAX_LENGTH = 3000

export async function updateSettings(values: SiteSettings): Promise<SettingsResult> {
  if (!(await isAdmin())) {
    return { ok: false, unauthorized: true, error: 'Sua sessão expirou. Entre novamente para salvar.' }
  }

  const data = {} as SiteSettings
  for (const field of SETTINGS_FIELDS) {
    const value = String(values?.[field.key] ?? '').trim()
    if (field.required && !value) return { ok: false, error: `Preencha o campo "${field.label}".` }
    if (value.length > MAX_LENGTH) return { ok: false, error: `O campo "${field.label}" está muito longo.` }
    data[field.key] = value
  }

  data.whatsappPhone = normalizePhone(data.whatsappPhone)
  if (!/^55\d{10,11}$/.test(data.whatsappPhone)) {
    return {
      ok: false,
      error: 'WhatsApp inválido. Use 55 + DDD + número, só números. Ex: 5511912345678'
    }
  }

  if (data.storeUrl) {
    if (!/^https?:\/\//i.test(data.storeUrl)) data.storeUrl = `https://${data.storeUrl}`
    try {
      new URL(data.storeUrl)
    } catch {
      return { ok: false, error: 'Link da loja virtual inválido. Ex: https://www.minhaloja.com.br' }
    }
  }

  if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
    return { ok: false, error: 'E-mail inválido.' }
  }

  try {
    await saveSettings(data)
  } catch (error) {
    console.error('Erro ao salvar configurações:', error)
    return { ok: false, error: 'Não foi possível salvar agora. Verifique a internet e tente novamente.' }
  }

  revalidateTag(SETTINGS_CACHE_TAG)
  revalidatePath('/', 'layout')
  return { ok: true, settings: data }
}
