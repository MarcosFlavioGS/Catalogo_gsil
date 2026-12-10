'use client'

// One order in the admin list: customer, delivery/address, items with table/discount, status, note,
// "Chamar no WhatsApp" and delete.

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { formatPrice } from '@/lib/format'
import { formatAdjustment } from '@/lib/pricing'
import { whatsappLink } from '@/lib/whatsapp'
import { DELIVERY_LABELS, formatAddress, type Order, type OrderStatus } from '@/lib/order-types'
import { deleteOrder, updateOrder } from './actions'

// Duplicated from lib/orders (server-only module) so this client component stays light
const STATUS_LABELS: Record<OrderStatus, string> = {
  novo: 'Novo',
  em_contato: 'Em contato',
  fechado: 'Fechado',
  cancelado: 'Cancelado'
}
const STATUS_STYLES: Record<OrderStatus, string> = {
  novo: 'bg-blue-100 text-blue-800 border-blue-200',
  em_contato: 'bg-amber-100 text-amber-800 border-amber-200',
  fechado: 'bg-green-100 text-green-800 border-green-200',
  cancelado: 'bg-gray-100 text-gray-600 border-gray-200'
}

const dateFormat = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'America/Sao_Paulo'
})

function phoneForWhatsapp(phone?: string): string | null {
  const digits = String(phone ?? '').replace(/\D/g, '')
  if (digits.length === 10 || digits.length === 11) return '55' + digits // DDD + number
  if (digits.length >= 12) return digits
  return null
}

export function OrderCard({ order }: { order: Order }) {
  const router = useRouter()
  const [status, setStatus] = useState<OrderStatus>(order.status)
  const [note, setNote] = useState(order.adminNote)
  const [isPending, startTransition] = useTransition()
  const dirty = status !== order.status || note !== order.adminNote
  const { customer } = order
  const waPhone = phoneForWhatsapp(customer.phone)

  const save = () =>
    startTransition(async () => {
      const result = await updateOrder(order.id, status, note)
      if (!result.ok) {
        toast.error(result.error, { duration: 10000 })
        if (result.unauthorized) router.push('/login?from=/admin/orders')
        return
      }
      toast.success(`Pedido #${order.id} atualizado`)
      router.refresh()
    })

  const remove = () => {
    if (!confirm(`Excluir o pedido #${order.id}? Essa ação não pode ser desfeita.`)) return
    startTransition(async () => {
      const result = await deleteOrder(order.id)
      if (!result.ok) {
        toast.error(result.error, { duration: 10000 })
        return
      }
      toast.success(`Pedido #${order.id} excluído`)
      router.refresh()
    })
  }

  return (
    <Card>
      <CardContent className='p-4 sm:p-6 space-y-4'>
        <div className='flex flex-wrap items-center justify-between gap-2'>
          <div className='flex items-center gap-3'>
            <h2 className='text-lg font-bold'>Pedido #{order.id}</h2>
            <Badge
              variant='outline'
              className={STATUS_STYLES[order.status]}>
              {STATUS_LABELS[order.status]}
            </Badge>
          </div>
          <span className='text-sm text-muted-foreground'>
            {dateFormat.format(new Date(order.createdAt))}
          </span>
        </div>

        <div className='grid gap-4 md:grid-cols-2'>
          <div className='space-y-1 text-sm'>
            <p className='text-base font-semibold'>{customer.company || customer.name}</p>
            {customer.document && <p>CNPJ/CPF: {customer.document}</p>}
            {customer.company && <p>Contato: {customer.name}</p>}
            {customer.phone && <p>WhatsApp: {customer.phone}</p>}
            {customer.email && (
              <p>
                E-mail:{' '}
                <a
                  className='underline'
                  href={`mailto:${customer.email}`}>
                  {customer.email}
                </a>
              </p>
            )}
            {customer.delivery && (
              <div className='mt-2 rounded bg-muted p-2'>
                <p className='font-medium'>{DELIVERY_LABELS[customer.delivery]}</p>
                {customer.address && <p className='whitespace-pre-line'>{formatAddress(customer.address)}</p>}
              </div>
            )}
            {customer.city && !customer.address && <p>Cidade: {customer.city}</p>}
            {customer.notes && (
              <p className='mt-2 whitespace-pre-line rounded bg-muted p-2'>Observações: {customer.notes}</p>
            )}
          </div>

          <div className='text-sm'>
            <ul className='space-y-2'>
              {order.items.map((item, i) => (
                <li
                  key={i}
                  className='flex justify-between gap-2 border-b pb-2'>
                  <span>
                    <span className='font-medium'>
                      {item.quantity}× {item.name}
                    </span>
                    <span className='block text-muted-foreground'>
                      {[item.size, item.weight, item.length].filter(Boolean).join(' · ')}
                      {item.tierName ? ` · ${item.tierName}` : ''}
                      {item.discountPct ? ` · ${formatAdjustment(item.discountPct)} metragem` : ''}
                      {` · ${item.quantity} × ${formatPrice(item.price)}`}
                    </span>
                  </span>
                  <span className='whitespace-nowrap'>{formatPrice(item.price * item.quantity)}</span>
                </li>
              ))}
            </ul>
            <p className='flex justify-between font-bold pt-2'>
              <span>Total estimado</span>
              <span>{formatPrice(order.total)}</span>
            </p>
          </div>
        </div>

        <div className='grid gap-4 md:grid-cols-[200px_1fr]'>
          <div className='space-y-2'>
            <Label htmlFor={`status-${order.id}`}>Situação</Label>
            <select
              id={`status-${order.id}`}
              value={status}
              onChange={(e) => setStatus(e.target.value as OrderStatus)}
              className='flex h-10 w-full rounded-md border border-input bg-transparent px-3 text-sm'>
              {(Object.keys(STATUS_LABELS) as OrderStatus[]).map((s) => (
                <option
                  key={s}
                  value={s}>
                  {STATUS_LABELS[s]}
                </option>
              ))}
            </select>
          </div>
          <div className='space-y-2'>
            <Label htmlFor={`note-${order.id}`}>Anotações (só você vê)</Label>
            <Textarea
              id={`note-${order.id}`}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              placeholder='Ex: liguei dia 03, aguardando aprovação'
            />
          </div>
        </div>

        <div className='flex flex-wrap gap-2'>
          {waPhone && (
            <Button
              asChild
              className='bg-green-600 hover:bg-green-700'>
              <a
                href={whatsappLink(waPhone, `Olá ${customer.name}! Sobre o seu pedido #${order.id}...`)}
                target='_blank'
                rel='noopener noreferrer'>
                Chamar no WhatsApp
              </a>
            </Button>
          )}
          <Button
            onClick={save}
            disabled={!dirty || isPending}
            variant={dirty ? 'default' : 'outline'}>
            {isPending ? 'Salvando...' : 'Salvar'}
          </Button>
          <Button
            variant='ghost'
            className='text-destructive ml-auto'
            onClick={remove}
            disabled={isPending}>
            Excluir
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
