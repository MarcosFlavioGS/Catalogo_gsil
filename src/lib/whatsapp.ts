// WhatsApp links and the order message sent by the customer at checkout.

import { ProductCart } from '@/types/product'
import { formatPrice } from '@/lib/format'
import { ChosenOptions, PricedLine, formatKg, formatPct, priceLines } from '@/lib/pricing'
import { SiteSettings, normalizePhone } from '@/lib/site-settings'
import { DELIVERY_LABELS, OrderCustomer, formatAddress } from '@/lib/order-types'

export function whatsappLink(phone: string, text?: string): string {
  const base = `https://wa.me/${normalizePhone(phone)}`
  return text ? `${base}?text=${encodeURIComponent(text)}` : base
}

/** Prices every cart line (price tables chosen by quantity per product). See lib/pricing.ts */
export function priceCart(items: ProductCart[]) {
  return priceLines(items, (item) => item)
}

export function cartTotal(items: ProductCart[]): number {
  return priceCart(items).total
}

/** One priced line as shown in the message (from the browser's calculation or the server's). */
export interface MessageLine {
  name: string
  quantity: number
  size?: string
  weight?: string
  length?: string
  unitPrice: number
  lineTotal: number
  tierName?: string
  pricePerKg?: number
  /** Total roll weight (paper + tubete) */
  weightKg?: number
  tubeKg?: number
  discountPct?: number
}

const round3 = (n: number | undefined) => (n === undefined ? undefined : Math.round(n * 1000) / 1000)

/** Turns a priced cart line into what the message (and the saved order) records. */
export function toMessageLine<T extends ChosenOptions & { quantity: number }>(
  line: PricedLine<T>,
  name: string
): MessageLine {
  return {
    name,
    quantity: line.item.quantity,
    size: line.item.size || undefined,
    weight: line.item.weight || undefined,
    length: line.item.length || undefined,
    unitPrice: line.unitPrice,
    lineTotal: line.lineTotal,
    tierName: line.tier?.name,
    pricePerKg: line.tier?.pricePerKg,
    weightKg: round3(line.weightKg),
    tubeKg: line.tubeKg ? round3(line.tubeKg) : undefined,
    discountPct: line.discountPct || undefined
  }
}

export function buildOrderMessage(
  lines: MessageLine[],
  total: number,
  customer: OrderCustomer,
  settings: Pick<SiteSettings, 'orderGreeting' | 'orderClosing' | 'deliveryNote'>,
  orderId?: number
): string {
  const out: string[] = [settings.orderGreeting.trim(), '']
  if (orderId) out.push(`*Pedido #${orderId}*`, '')

  lines.forEach((line, index) => {
    out.push(`${index + 1}. ${line.name} — ${line.quantity} un.`)
    if (line.size) out.push(`   • Largura: ${line.size}`)
    if (line.weight) out.push(`   • Gramatura: ${line.weight}`)
    if (line.length) out.push(`   • Metragem: ${line.length}`)
    if (line.tierName)
      out.push(
        `   • Tabela: ${line.tierName}${line.pricePerKg ? ` (${formatPrice(line.pricePerKg)}/kg)` : ''}` +
          (line.weightKg ? ` · ${formatKg(line.weightKg)} por bobina` : '') +
          (line.tubeKg ? ` (com tubete ${formatKg(line.tubeKg)})` : '')
      )
    if (line.discountPct && line.discountPct > 0)
      out.push(`   • Desconto da metragem: ${formatPct(line.discountPct)}`)
    out.push(`   • Preço unitário: ${formatPrice(line.unitPrice)} · Subtotal: ${formatPrice(line.lineTotal)}`)
    out.push('')
  })
  out.push(`*Total estimado: ${formatPrice(total)}*`, '')

  out.push('*Dados do cliente*')
  if (customer.company) out.push(`Razão social / Nome: ${customer.company}`)
  if (customer.document) out.push(`CNPJ/CPF: ${customer.document}`)
  out.push(`Contato: ${customer.name}${customer.phone ? ` · ${customer.phone}` : ''}`)
  if (customer.email) out.push(`E-mail: ${customer.email}`)
  if (customer.city && !customer.address) out.push(`Cidade: ${customer.city}`)

  if (customer.delivery) {
    out.push('', `*Forma de entrega:* ${DELIVERY_LABELS[customer.delivery]}`)
    if (customer.delivery === 'entrega' && customer.address) {
      out.push(formatAddress(customer.address))
      if (settings.deliveryNote.trim()) out.push(`_${settings.deliveryNote.trim()}_`)
    }
  }

  if (customer.notes) out.push('', `Observações: ${customer.notes}`)
  if (settings.orderClosing.trim()) out.push('', settings.orderClosing.trim())
  return out.join('\n')
}
