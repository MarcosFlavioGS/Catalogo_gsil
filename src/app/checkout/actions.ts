'use server'

import { getProducts } from '@/lib/db'
import { OrderCustomer, OrderItem, insertOrder } from '@/lib/orders'

export interface CheckoutItem {
  id: string
  quantity: number
  size?: string
  weight?: string
  length?: string
}

export type CheckoutResult = { ok: true; orderId: number } | { ok: false; error: string }

const MAX_ITEMS = 50
const MAX_QUANTITY = 100_000

function clean(value: unknown, max = 200): string {
  return String(value ?? '')
    .trim()
    .slice(0, max)
}

/**
 * Saves the order before the customer is sent to WhatsApp, so the admin has it even if the
 * message is never sent. Public (no login), so input is bounded and prices come from our own
 * product list (served from cache — validating costs no extra database reads).
 */
export async function placeOrder(
  customerInput: OrderCustomer & { website?: string },
  cart: CheckoutItem[]
): Promise<CheckoutResult> {
  // Honeypot: real customers never see or fill this field
  if (customerInput?.website) return { ok: true, orderId: 0 }

  const customer: OrderCustomer = {
    name: clean(customerInput?.name, 120),
    phone: clean(customerInput?.phone, 40),
    email: clean(customerInput?.email, 160),
    company: clean(customerInput?.company, 160),
    document: clean(customerInput?.document, 30),
    city: clean(customerInput?.city, 120),
    notes: clean(customerInput?.notes, 1000)
  }
  if (!customer.name) return { ok: false, error: 'Informe seu nome.' }
  if (!Array.isArray(cart) || cart.length === 0) return { ok: false, error: 'Seu carrinho está vazio.' }
  if (cart.length > MAX_ITEMS) return { ok: false, error: 'Muitos itens no pedido.' }

  const products = new Map((await getProducts()).map((p) => [p.id, p]))
  const items: OrderItem[] = []
  for (const line of cart) {
    const product = products.get(String(line?.id))
    const quantity = Math.floor(Number(line?.quantity))
    if (!product || !Number.isFinite(quantity) || quantity < 1 || quantity > MAX_QUANTITY) continue
    items.push({
      productId: product.id,
      name: product.name,
      price: product.price,
      quantity,
      size: clean(line.size, 60) || undefined,
      weight: clean(line.weight, 60) || undefined,
      length: clean(line.length, 60) || undefined
    })
  }
  if (items.length === 0) return { ok: false, error: 'Os produtos do carrinho não estão mais disponíveis.' }

  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0)
  try {
    const orderId = await insertOrder(customer, items, Math.round(total * 100) / 100)
    return { ok: true, orderId }
  } catch (error) {
    console.error('Erro ao salvar pedido:', error)
    return { ok: false, error: 'Não foi possível registrar o pedido.' }
  }
}
