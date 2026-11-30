'use server'

import { getProducts } from '@/lib/db'
import { OrderItem, insertOrder } from '@/lib/orders'
import { OrderAddress, OrderCustomer } from '@/lib/order-types'
import { priceLines } from '@/lib/pricing'
import type { MessageLine } from '@/lib/whatsapp'
import { validateCustomer } from './validation'

export interface CheckoutItem {
  id: string
  quantity: number
  size?: string
  weight?: string
  length?: string
}

export type CheckoutResult =
  | { ok: true; orderId: number; lines: MessageLine[]; total: number }
  | { ok: false; error: string; invalid?: boolean }

const MAX_ITEMS = 50
const MAX_QUANTITY = 100_000

function clean(value: unknown, max = 200): string {
  return String(value ?? '')
    .trim()
    .slice(0, max)
}

/**
 * Saves the order before the customer is sent to WhatsApp, so the admin has it even if the
 * message is never sent. Public (no login): input is bounded, and every price is recomputed here
 * from our own product data (served from cache — validating costs no extra database reads).
 * Returns the priced lines so the WhatsApp message shows exactly what was saved.
 */
export async function placeOrder(
  customerInput: OrderCustomer & { website?: string },
  cart: CheckoutItem[]
): Promise<CheckoutResult> {
  // Honeypot: real customers never see or fill this field
  if (customerInput?.website) return { ok: false, error: 'Não foi possível registrar o pedido.' }

  const address = customerInput?.address
  const customer: OrderCustomer = {
    name: clean(customerInput?.name, 120),
    phone: clean(customerInput?.phone, 40),
    email: clean(customerInput?.email, 160),
    company: clean(customerInput?.company, 160),
    document: clean(customerInput?.document, 30),
    delivery: customerInput?.delivery === 'entrega' ? 'entrega' : 'retirada',
    address:
      customerInput?.delivery === 'entrega' && address
        ? ({
            cep: clean(address.cep, 12),
            street: clean(address.street, 160),
            number: clean(address.number, 20),
            complement: clean(address.complement, 80),
            district: clean(address.district, 80),
            city: clean(address.city, 80),
            state: clean(address.state, 2).toUpperCase()
          } satisfies OrderAddress)
        : undefined,
    notes: clean(customerInput?.notes, 1000)
  }
  const invalid = validateCustomer(customer)
  if (invalid) return { ok: false, error: invalid, invalid: true }
  if (!Array.isArray(cart) || cart.length === 0)
    return { ok: false, error: 'Seu carrinho está vazio.', invalid: true }
  if (cart.length > MAX_ITEMS) return { ok: false, error: 'Muitos itens no pedido.', invalid: true }

  const products = new Map((await getProducts()).map((p) => [p.id, p]))
  const valid = cart
    .map((line) => ({
      id: String(line?.id),
      quantity: Math.floor(Number(line?.quantity)),
      size: clean(line?.size, 60),
      weight: clean(line?.weight, 60),
      length: clean(line?.length, 60)
    }))
    .filter(
      (l) =>
        products.has(l.id) && Number.isFinite(l.quantity) && l.quantity >= 1 && l.quantity <= MAX_QUANTITY
    )
  if (valid.length === 0)
    return { ok: false, error: 'Os produtos do carrinho não estão mais disponíveis.', invalid: true }

  const priced = priceLines(valid, (line) => products.get(line.id)!)
  const lines: MessageLine[] = priced.lines.map(({ item, unitPrice, lineTotal, tier, weightKg }) => ({
    name: products.get(item.id)!.name,
    quantity: item.quantity,
    size: item.size || undefined,
    weight: item.weight || undefined,
    length: item.length || undefined,
    unitPrice,
    lineTotal,
    tierName: tier?.name,
    pricePerKg: tier?.pricePerKg,
    weightKg: weightKg !== undefined ? Math.round(weightKg * 1000) / 1000 : undefined
  }))
  const items: OrderItem[] = lines.map((l, i) => ({
    productId: valid[i].id,
    name: l.name,
    price: l.unitPrice,
    quantity: l.quantity,
    size: l.size,
    weight: l.weight,
    length: l.length,
    tierName: l.tierName,
    pricePerKg: l.pricePerKg,
    weightKg: l.weightKg
  }))

  try {
    const orderId = await insertOrder(customer, items, priced.total)
    return { ok: true, orderId, lines, total: priced.total }
  } catch (error) {
    console.error('Erro ao salvar pedido:', error)
    return { ok: false, error: 'Não foi possível registrar o pedido.' }
  }
}
