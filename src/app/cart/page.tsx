'use client'

// Cart page. Prices come from priceCart(), so the price table follows the total quantity per product.

import Image from 'next/image'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, ShoppingCart, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import useCartStore, { useCartHydrated, cartLineKey } from '@/app/store'
import { SiteShell } from '@/components/site-shell'
import { Button } from '@/components/ui/button'
import { QuantityStepper } from '@/components/quantity-stepper'
import { formatPrice } from '@/lib/format'
import { priceCart } from '@/lib/whatsapp'

export default function CartPage() {
  const { items, itemCount, removeItem, updateQuantity } = useCartStore()
  const hydrated = useCartHydrated()
  const priced = priceCart(items)

  if (!hydrated) {
    return (
      <SiteShell>
        <div
          className='container mx-auto px-4 py-24 text-center text-muted-foreground'
          aria-busy='true'>
          Carregando…
        </div>
      </SiteShell>
    )
  }

  if (items.length === 0) {
    return (
      <SiteShell>
        <div className='container mx-auto px-4 py-16 sm:py-24'>
          <div className='mx-auto flex max-w-md flex-col items-center text-center'>
            <span className='flex h-16 w-16 items-center justify-center rounded-full bg-accent text-primary'>
              <ShoppingCart
                className='h-7 w-7'
                aria-hidden='true'
              />
            </span>
            <h1 className='mt-6 text-2xl font-bold sm:text-3xl'>Seu carrinho está vazio</h1>
            <p className='mt-2 text-muted-foreground'>
              Explore o catálogo, escolha as opções de cada produto e adicione ao carrinho para montar seu
              pedido.
            </p>
            <Button
              asChild
              size='lg'
              className='mt-8'>
              <Link href='/'>Ver catálogo</Link>
            </Button>
          </div>
        </div>
      </SiteShell>
    )
  }

  return (
    <SiteShell whatsappFab={false}>
      <div className='container mx-auto px-4 py-8 sm:py-12'>
        <div className='mb-8 flex flex-wrap items-end justify-between gap-3'>
          <div>
            <h1 className='text-3xl font-bold sm:text-4xl'>Carrinho</h1>
            <p className='mt-1 text-muted-foreground'>
              {itemCount === 1 ? '1 unidade' : `${itemCount} unidades`} em{' '}
              {items.length === 1 ? '1 item' : `${items.length} itens`}
            </p>
          </div>
          <Link
            href='/'
            className='inline-flex items-center gap-1.5 rounded-md text-sm font-medium text-primary hover:underline'>
            <ArrowLeft
              className='h-4 w-4'
              aria-hidden='true'
            />
            Continuar comprando
          </Link>
        </div>

        <div className='grid gap-8 lg:grid-cols-[1fr_360px]'>
          <ul className='space-y-4'>
            {items.map((item, index) => {
              const key = cartLineKey(item)
              const line = priced.lines[index]
              const options = [
                item.size && { label: 'Largura', value: item.size },
                item.weight && { label: 'Gramatura', value: item.weight },
                item.length && { label: 'Metragem', value: item.length }
              ].filter(Boolean) as { label: string; value: string }[]

              return (
                <li
                  key={key}
                  className='flex gap-4 rounded-xl border bg-card p-4 shadow-sm sm:p-5'>
                  <Link
                    href={`/products/${item.id}`}
                    className='relative h-20 w-20 shrink-0 overflow-hidden rounded-lg border bg-white sm:h-28 sm:w-28'>
                    <Image
                      src={item.imageUrl}
                      alt={item.name}
                      fill
                      sizes='112px'
                      className='object-contain p-1.5'
                    />
                  </Link>

                  <div className='flex min-w-0 flex-1 flex-col gap-3'>
                    <div className='flex items-start justify-between gap-2'>
                      <div className='min-w-0'>
                        <h2 className='font-semibold leading-snug sm:text-lg'>
                          <Link
                            href={`/products/${item.id}`}
                            className='rounded hover:underline'>
                            {item.name}
                          </Link>
                        </h2>
                        {options.length > 0 && (
                          <dl className='mt-1.5 flex flex-wrap gap-1.5'>
                            {options.map((o) => (
                              <div
                                key={o.label}
                                className='inline-flex gap-1 rounded-md bg-secondary px-2 py-0.5 text-xs'>
                                <dt className='text-muted-foreground'>{o.label}:</dt>
                                <dd className='font-medium'>{o.value}</dd>
                              </div>
                            ))}
                          </dl>
                        )}
                      </div>
                      <Button
                        variant='ghost'
                        size='icon'
                        aria-label={`Remover ${item.name} do carrinho`}
                        onClick={() => {
                          removeItem(key)
                          toast(`${item.name} removido do carrinho`)
                        }}
                        className='-mr-2 -mt-2 shrink-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive'>
                        <Trash2 aria-hidden='true' />
                      </Button>
                    </div>

                    <div className='mt-auto flex flex-wrap items-end justify-between gap-3'>
                      <QuantityStepper
                        size='sm'
                        value={item.quantity}
                        onChange={(q) => updateQuantity(key, q)}
                        label={`Quantidade de ${item.name}`}
                      />
                      <div className='text-right'>
                        <p className='text-xs text-muted-foreground'>
                          {item.quantity} × {formatPrice(line.unitPrice)}
                          {line.tier ? ` · ${line.tier.name}` : ''}
                        </p>
                        <p className='font-bold tabular-nums'>{formatPrice(line.lineTotal)}</p>
                      </div>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>

          <aside className='lg:sticky lg:top-24 lg:self-start'>
            <div className='rounded-xl border bg-card p-5 shadow-sm sm:p-6'>
              <h2 className='text-lg font-semibold'>Resumo</h2>
              <dl className='mt-4 space-y-2 text-sm'>
                <div className='flex justify-between'>
                  <dt className='text-muted-foreground'>Itens</dt>
                  <dd className='tabular-nums'>{items.length}</dd>
                </div>
                <div className='flex justify-between'>
                  <dt className='text-muted-foreground'>Unidades</dt>
                  <dd className='tabular-nums'>{itemCount}</dd>
                </div>
                <div className='flex items-baseline justify-between border-t pt-3'>
                  <dt className='font-semibold'>Total estimado</dt>
                  <dd className='text-2xl font-bold tabular-nums text-primary'>
                    {formatPrice(priced.total)}
                  </dd>
                </div>
              </dl>
              <p className='mt-3 text-xs leading-relaxed text-muted-foreground'>
                Não há pagamento pelo site. Você envia o pedido pelo WhatsApp e nossa equipe confirma valores
                e condições.
              </p>
              <Button
                asChild
                size='lg'
                className='mt-5 w-full'>
                <Link href='/checkout'>
                  Finalizar pedido
                  <ArrowRight aria-hidden='true' />
                </Link>
              </Button>
            </div>
          </aside>
        </div>
      </div>
    </SiteShell>
  )
}
