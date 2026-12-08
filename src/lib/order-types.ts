// Order data shapes, shared by the checkout (browser), the server actions and the admin.
// Safe to import anywhere (no server code here).

export const ORDER_STATUSES = ['novo', 'em_contato', 'fechado', 'cancelado'] as const
export type OrderStatus = (typeof ORDER_STATUSES)[number]

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  novo: 'Novo',
  em_contato: 'Em contato',
  fechado: 'Fechado',
  cancelado: 'Cancelado'
}

export type DeliveryMethod = 'entrega' | 'retirada'

export const DELIVERY_LABELS: Record<DeliveryMethod, string> = {
  entrega: 'Entrega no endereço',
  retirada: 'Retirada no local'
}

export interface OrderAddress {
  cep: string
  street: string
  number: string
  complement?: string
  district: string
  city: string
  /** UF, e.g. "SP" */
  state: string
}

export interface OrderCustomer {
  /** Contact person */
  name: string
  phone?: string
  email?: string
  /** Razão social (company) or full name (individual) */
  company?: string
  /** CNPJ or CPF */
  document?: string
  delivery?: DeliveryMethod
  /** Required when delivery is 'entrega' */
  address?: OrderAddress
  /** Older orders (before the address form) only had a city */
  city?: string
  notes?: string
}

export interface OrderItem {
  productId: string
  name: string
  /** Unit price charged (already includes the price table) */
  price: number
  quantity: number
  size?: string
  weight?: string
  length?: string
  /** Price table that applied, e.g. "Atacado" */
  tierName?: string
  pricePerKg?: number
  /** Total roll weight, paper + tubete */
  weightKg?: number
  tubeKg?: number
  /** Metragem discount applied, in % */
  discountPct?: number
}

export interface Order {
  id: number
  createdAt: string
  status: OrderStatus
  customer: OrderCustomer
  items: OrderItem[]
  total: number
  adminNote: string
}

/** "Rua X, 123, Sala 4 — Centro\nCampinas/SP — CEP 13010-000" */
export function formatAddress(a: OrderAddress): string {
  const line1 = [a.street, a.number, a.complement].filter(Boolean).join(', ')
  const cep = a.cep.replace(/\D/g, '').replace(/^(\d{5})(\d{3})$/, '$1-$2')
  return `${line1}${a.district ? ` — ${a.district}` : ''}\n${a.city}/${a.state} — CEP ${cep}`
}

/** Light CPF/CNPJ check (length + check digits). Returns the kind, or null when invalid. */
export function documentKind(value: string): 'CPF' | 'CNPJ' | null {
  const d = String(value ?? '').replace(/\D/g, '')
  if (/^(\d)\1+$/.test(d)) return null
  const digit = (base: string, weights: number[]) => {
    const sum = weights.reduce((acc, w, i) => acc + Number(base[i]) * w, 0)
    const rest = sum % 11
    return rest < 2 ? 0 : 11 - rest
  }
  if (d.length === 11) {
    const d1 = digit(d, [10, 9, 8, 7, 6, 5, 4, 3, 2])
    const d2 = digit(d, [11, 10, 9, 8, 7, 6, 5, 4, 3, 2])
    return d1 === Number(d[9]) && d2 === Number(d[10]) ? 'CPF' : null
  }
  if (d.length === 14) {
    const d1 = digit(d, [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2])
    const d2 = digit(d, [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2])
    return d1 === Number(d[12]) && d2 === Number(d[13]) ? 'CNPJ' : null
  }
  return null
}
