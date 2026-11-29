import { ProductCart } from '@/types/product'
import { formatPrice } from '@/lib/format'
import { SiteSettings, normalizePhone } from '@/lib/site-settings'

export function whatsappLink(phone: string, text?: string): string {
  const base = `https://wa.me/${normalizePhone(phone)}`
  return text ? `${base}?text=${encodeURIComponent(text)}` : base
}

export function cartTotal(items: ProductCart[]): number {
  return items.reduce((total, item) => total + item.price * item.quantity, 0)
}

export function buildOrderMessage(
  items: ProductCart[],
  customer: {
    name: string
    email?: string
    phone?: string
    company?: string
    document?: string
    city?: string
    notes?: string
  },
  settings: Pick<SiteSettings, 'orderGreeting' | 'orderClosing'>,
  orderId?: number
): string {
  const lines: string[] = [settings.orderGreeting.trim(), '']
  if (orderId) lines.push(`*Pedido #${orderId}*`, '')

  items.forEach((item, index) => {
    lines.push(`${index + 1}. ${item.name} — ${item.quantity} un.`)
    if (item.size) lines.push(`   • Tamanho: ${item.size}`)
    if (item.weight) lines.push(`   • Gramatura: ${item.weight}`)
    if (item.length) lines.push(`   • Metragem: ${item.length}`)
    lines.push(`   • Preço unitário: ${formatPrice(item.price)}`)
    lines.push('')
  })

  lines.push(`Total estimado: ${formatPrice(cartTotal(items))}`, '')
  lines.push(`Nome: ${customer.name}`)
  if (customer.company) lines.push(`Empresa: ${customer.company}`)
  if (customer.document) lines.push(`CNPJ/CPF: ${customer.document}`)
  if (customer.phone) lines.push(`Telefone: ${customer.phone}`)
  if (customer.email) lines.push(`E-mail: ${customer.email}`)
  if (customer.city) lines.push(`Cidade: ${customer.city}`)
  if (customer.notes) lines.push(`Observações: ${customer.notes}`)
  if (settings.orderClosing.trim()) lines.push('', settings.orderClosing.trim())

  return lines.join('\n')
}
