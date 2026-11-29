import 'server-only'
import { neon } from '@neondatabase/serverless'

// Orders are stored as one row each (customer + items as JSON) to keep the free-tier database cheap:
// one INSERT per order, two small SELECTs when the admin opens the Pedidos page.

export const ORDER_STATUSES = ['novo', 'em_contato', 'fechado', 'cancelado'] as const
export type OrderStatus = (typeof ORDER_STATUSES)[number]

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  novo: 'Novo',
  em_contato: 'Em contato',
  fechado: 'Fechado',
  cancelado: 'Cancelado'
}

export interface OrderCustomer {
  name: string
  phone?: string
  email?: string
  company?: string
  document?: string
  city?: string
  notes?: string
}

export interface OrderItem {
  productId: string
  name: string
  price: number
  quantity: number
  size?: string
  weight?: string
  length?: string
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

function sql() {
  const url = process.env.DATABASE_URL
  if (!url) throw new Error('DATABASE_URL não configurada')
  return neon(url)
}

interface OrderRow {
  id: number
  created_at: string | Date
  status: OrderStatus
  customer: OrderCustomer
  items: OrderItem[]
  total: string | number
  admin_note: string | null
}

function toOrder(row: OrderRow): Order {
  return {
    id: row.id,
    createdAt: new Date(row.created_at).toISOString(),
    status: row.status,
    customer: row.customer,
    items: row.items,
    total: Number(row.total),
    adminNote: row.admin_note ?? ''
  }
}

export async function insertOrder(
  customer: OrderCustomer,
  items: OrderItem[],
  total: number
): Promise<number> {
  const rows = (await sql()`
    INSERT INTO orders (customer, items, total)
    VALUES (${JSON.stringify(customer)}::jsonb, ${JSON.stringify(items)}::jsonb, ${total})
    RETURNING id
  `) as { id: number }[]
  return rows[0].id
}

export const ORDERS_PAGE_SIZE = 30

export async function listOrders(
  status: OrderStatus | 'todos',
  page: number
): Promise<{ orders: Order[]; hasMore: boolean; counts: Record<string, number> }> {
  const db = sql()
  const offset = Math.max(0, page - 1) * ORDERS_PAGE_SIZE
  const limit = ORDERS_PAGE_SIZE + 1
  const [rows, countRows] = await Promise.all([
    status === 'todos'
      ? db`SELECT * FROM orders ORDER BY created_at DESC LIMIT ${limit} OFFSET ${offset}`
      : db`SELECT * FROM orders WHERE status = ${status} ORDER BY created_at DESC LIMIT ${limit} OFFSET ${offset}`,
    db`SELECT status, count(*)::int AS n FROM orders GROUP BY status`
  ])
  const typed = rows as OrderRow[]
  const counts: Record<string, number> = { todos: 0 }
  for (const r of countRows as { status: string; n: number }[]) {
    counts[r.status] = r.n
    counts.todos += r.n
  }
  return {
    orders: typed.slice(0, ORDERS_PAGE_SIZE).map(toOrder),
    hasMore: typed.length > ORDERS_PAGE_SIZE,
    counts
  }
}

export async function updateOrderRow(id: number, status: OrderStatus, adminNote: string): Promise<boolean> {
  const rows = await sql()`
    UPDATE orders SET status = ${status}, admin_note = ${adminNote}, updated_at = now()
    WHERE id = ${id} RETURNING id
  `
  return rows.length > 0
}

export async function deleteOrderRow(id: number): Promise<boolean> {
  const rows = await sql()`DELETE FROM orders WHERE id = ${id} RETURNING id`
  return rows.length > 0
}
