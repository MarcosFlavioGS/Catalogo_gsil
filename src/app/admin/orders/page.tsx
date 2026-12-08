// Admin → Pedidos: orders filtered by status, 30 per page, with counts per status.
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { ORDER_STATUSES, ORDER_STATUS_LABELS, OrderStatus, listOrders } from '@/lib/orders'
import { OrderCard } from './order-card'

export const dynamic = 'force-dynamic'

type Filter = OrderStatus | 'todos'

export default async function OrdersPage({
  searchParams
}: {
  searchParams: Promise<{ status?: string; page?: string }>
}) {
  const params = await searchParams
  const status: Filter = ORDER_STATUSES.includes(params.status as OrderStatus)
    ? (params.status as OrderStatus)
    : params.status === 'todos'
      ? 'todos'
      : 'novo'
  const page = Math.max(1, Number(params.page) || 1)
  const { orders, hasMore, counts } = await listOrders(status, page)

  const filters: Filter[] = ['novo', 'em_contato', 'fechado', 'cancelado', 'todos']
  const href = (s: Filter, p = 1) => `/admin/orders?status=${s}${p > 1 ? `&page=${p}` : ''}`

  return (
    <div className='container mx-auto px-4 py-8'>
      <h1 className='text-3xl font-bold mb-2'>Pedidos</h1>
      <p className='text-muted-foreground mb-6'>
        Pedidos feitos pelo site. Todo pedido aparece aqui, mesmo se o cliente não chegou a enviar a mensagem
        no WhatsApp.
      </p>

      <nav
        aria-label='Filtrar pedidos'
        className='flex flex-wrap gap-2 mb-6'>
        {filters.map((f) => (
          <Button
            key={f}
            asChild
            variant={f === status ? 'default' : 'outline'}>
            <Link href={href(f)}>
              {f === 'todos' ? 'Todos' : ORDER_STATUS_LABELS[f]} ({counts[f] ?? 0})
            </Link>
          </Button>
        ))}
      </nav>

      {orders.length === 0 ? (
        <p className='text-muted-foreground py-12 text-center'>Nenhum pedido aqui.</p>
      ) : (
        <div className='space-y-4'>
          {orders.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
            />
          ))}
        </div>
      )}

      <div className='flex justify-between mt-8'>
        {page > 1 ? (
          <Button
            asChild
            variant='outline'>
            <Link href={href(status, page - 1)}>← Mais recentes</Link>
          </Button>
        ) : (
          <span />
        )}
        {hasMore && (
          <Button
            asChild
            variant='outline'>
            <Link href={href(status, page + 1)}>Mais antigos →</Link>
          </Button>
        )}
      </div>
    </div>
  )
}
