'use client'

// Product page (client): gallery, option chips, price tables with "leve mais X" hint, weight
// (paper + tubete), metragem discount and add to cart.

import Link from 'next/link'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { toast } from 'sonner'
import { ShoppingCart } from 'lucide-react'
import useCartStore from '@/app/store'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ProductImage } from '@/components/product-image'
import { OptionChips } from '@/components/option-chips'
import { QuantityStepper } from '@/components/quantity-stepper'
import { WhatsAppIcon } from '@/components/whatsapp'
import { useSettings } from '@/components/settings-provider'
import { Product, ProductCart } from '@/types/product'
import { cn } from '@/lib/utils'
import { formatPrice } from '@/lib/format'
import {
  formatKg,
  formatPct,
  hasPriceTables,
  lengthDiscountPct,
  priceWithTier,
  rollWeightKg,
  sortTiers,
  unitPrice
} from '@/lib/pricing'
import { whatsappLink } from '@/lib/whatsapp'

function Gallery({ images, name }: { images: string[]; name: string }) {
  const [active, setActive] = useState(0)
  const current = images[active] ?? images[0]

  return (
    <div className='space-y-3'>
      <ProductImage
        src={current}
        alt={images.length > 1 ? `${name} — foto ${active + 1} de ${images.length}` : name}
        priority
        sizes='(min-width: 768px) 50vw, 100vw'
        className='aspect-square rounded-xl border shadow-sm'
        imageClassName='p-6'
      />
      {images.length > 1 && (
        <ul className='grid grid-cols-5 gap-2'>
          {images.map((url, index) => (
            <li key={url}>
              <button
                type='button'
                onClick={() => setActive(index)}
                aria-label={`Ver foto ${index + 1}`}
                aria-current={index === active}
                className={cn(
                  'relative block aspect-square w-full overflow-hidden rounded-md border bg-white transition',
                  index === active ? 'border-primary ring-2 ring-primary' : 'opacity-75 hover:opacity-100'
                )}>
                <Image
                  src={url}
                  alt=''
                  fill
                  sizes='96px'
                  className='object-contain p-1'
                />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export function ProductDetail({ product }: { product: Product }) {
  const router = useRouter()
  const settings = useSettings()
  const addItem = useCartStore((state) => state.addItem)
  // Units of this product already in the cart count towards the quantity price tables
  const inCart = useCartStore((state) =>
    state.items.filter((i) => i.id === product.id).reduce((sum, i) => sum + i.quantity, 0)
  )

  const [selectedSize, setSelectedSize] = useState<string>(product.sizeOptions?.[0] ?? '')
  const [selectedWeight, setSelectedWeight] = useState<string>(product.weight?.[0] ?? '')
  const [selectedLength, setSelectedLength] = useState<string>(product.lengthOptions?.[0] ?? '')
  const [quantity, setQuantity] = useState<number>(1)

  const options = { size: selectedSize, weight: selectedWeight, length: selectedLength }
  const totalQuantity = quantity + inCart
  const price = unitPrice(product, options, totalQuantity)
  const subtotal = price.unitPrice * quantity
  const tiers = hasPriceTables(product) ? sortTiers(product.priceTiers) : []
  const weightKg = rollWeightKg(options)
  const nextTier = tiers.find((t) => t.minQuantity > totalQuantity)
  const lengthDiscounts = tiers.length
    ? (product.lengthOptions ?? [])
        .map((l) => [l, lengthDiscountPct(product, l)] as const)
        .filter(([, pct]) => pct > 0)
    : []

  const handleAddToCart = () => {
    const productCart: ProductCart = {
      id: product.id,
      name: product.name,
      description: product.description,
      price: product.price,
      priceTiers: product.priceTiers,
      tubeWeights: product.tubeWeights,
      lengthDiscounts: product.lengthDiscounts,
      category: product.category,
      imageUrl: product.imageUrl,
      size: selectedSize,
      weight: selectedWeight,
      length: selectedLength,
      quantity
    }
    addItem(productCart)

    const details = [selectedSize, selectedWeight, selectedLength].filter(Boolean).join(' · ')
    toast.success('Adicionado ao carrinho', {
      description: `${quantity}× ${product.name}${details ? ` (${details})` : ''}`,
      action: { label: 'Ver carrinho', onClick: () => router.push('/cart') }
    })
  }

  const questionText = `Olá! Tenho uma dúvida sobre o produto: ${product.name}`

  return (
    <div className='grid gap-8 md:grid-cols-2 lg:gap-12'>
      <div className='md:sticky md:top-24 md:self-start'>
        <Gallery
          images={product.images.length ? product.images : [product.imageUrl]}
          name={product.name}
        />
      </div>

      <div className='space-y-7'>
        <div className='space-y-3'>
          {product.category && <Badge variant='kraft'>{product.category}</Badge>}
          <h1 className='text-3xl font-bold leading-tight sm:text-4xl'>{product.name}</h1>
          <div className='flex flex-wrap items-baseline gap-x-2'>
            <span className='text-3xl font-bold tabular-nums text-primary'>
              {formatPrice(price.unitPrice)}
            </span>
            <span className='text-sm text-muted-foreground'>
              por unidade{price.tier ? ` · tabela ${price.tier.name}` : ''}
            </span>
          </div>
          {price.weightKg !== undefined && (
            <p className='text-sm text-muted-foreground'>
              Peso aproximado da bobina: {formatKg(price.weightKg)}
              {price.tubeKg
                ? ` (papel ${formatKg(price.paperKg ?? 0)} + tubete ${formatKg(price.tubeKg)})`
                : ''}
            </p>
          )}
          {price.discountPct && price.discountPct > 0 ? (
            <p className='inline-flex rounded-full bg-green-100 px-2.5 py-0.5 text-sm font-medium text-green-800'>
              {formatPct(price.discountPct)} de desconto nesta metragem
            </p>
          ) : null}
          {product.description && (
            <p className='whitespace-pre-line text-base leading-relaxed text-muted-foreground'>
              {product.description}
            </p>
          )}
        </div>

        <div className='space-y-6 rounded-xl border bg-card p-5 shadow-sm sm:p-6'>
          {product.sizeOptions && product.sizeOptions.length > 0 && (
            <OptionChips
              name='tamanho'
              legend='Largura'
              options={product.sizeOptions}
              value={selectedSize}
              onChange={setSelectedSize}
            />
          )}
          {product.weight && product.weight.length > 0 && (
            <OptionChips
              name='gramatura'
              legend='Gramatura'
              options={product.weight}
              value={selectedWeight}
              onChange={setSelectedWeight}
            />
          )}
          {product.lengthOptions && product.lengthOptions.length > 0 && (
            <OptionChips
              name='metragem'
              legend='Metragem'
              options={product.lengthOptions}
              value={selectedLength}
              onChange={setSelectedLength}
            />
          )}
          {lengthDiscounts.length > 0 && (
            <p className='-mt-3 text-sm text-muted-foreground'>
              Desconto por metragem:{' '}
              {lengthDiscounts.map(([length, pct]) => `${length} −${formatPct(pct)}`).join(' · ')}
            </p>
          )}

          {tiers.length > 0 && weightKg !== null && (
            <div className='space-y-2.5'>
              <p className='text-sm font-semibold'>Preço por quantidade</p>
              <ul className='grid gap-2 sm:grid-cols-2'>
                {tiers.map((tier) => {
                  const active = price.tier?.name === tier.name
                  return (
                    <li
                      key={tier.name}
                      aria-current={active}
                      className={cn(
                        'flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5 text-sm',
                        active ? 'border-primary bg-primary/5 ring-1 ring-primary' : 'text-muted-foreground'
                      )}>
                      <span>
                        <span className={cn('block font-semibold', active && 'text-foreground')}>
                          {tier.name}
                        </span>
                        <span className='block text-xs'>
                          {tier.minQuantity === 1
                            ? 'a partir de 1 un.'
                            : `a partir de ${tier.minQuantity} un.`}
                        </span>
                      </span>
                      <span className={cn('font-bold tabular-nums', active && 'text-primary')}>
                        {formatPrice(priceWithTier(product, options, tier)?.unitPrice ?? 0)}
                      </span>
                    </li>
                  )
                })}
              </ul>
              {nextTier && (
                <p className='text-sm text-muted-foreground'>
                  Leve mais {nextTier.minQuantity - totalQuantity} e pague{' '}
                  <strong className='text-foreground'>
                    {formatPrice(priceWithTier(product, options, nextTier)?.unitPrice ?? 0)}
                  </strong>{' '}
                  cada (tabela {nextTier.name}).
                </p>
              )}
              {inCart > 0 && (
                <p className='text-xs text-muted-foreground'>
                  Inclui {inCart} {inCart === 1 ? 'unidade' : 'unidades'} deste produto que já estão no
                  carrinho.
                </p>
              )}
            </div>
          )}

          <div className='space-y-2.5'>
            <p className='text-sm font-semibold'>Quantidade</p>
            <div className='flex flex-wrap items-center justify-between gap-4'>
              <QuantityStepper
                value={quantity}
                onChange={setQuantity}
              />
              <p className='text-sm text-muted-foreground'>
                Subtotal{' '}
                <span className='text-lg font-bold tabular-nums text-foreground'>
                  {formatPrice(subtotal)}
                </span>
              </p>
            </div>
          </div>

          {/* Desktop actions */}
          <div className='hidden gap-3 md:flex'>
            <Button
              size='lg'
              className='flex-1'
              onClick={handleAddToCart}>
              <ShoppingCart aria-hidden='true' />
              Adicionar ao carrinho
            </Button>
            <Button
              size='lg'
              variant='outline'
              asChild>
              <Link href='/cart'>Ver carrinho</Link>
            </Button>
          </div>
        </div>

        {settings.whatsappPhone && (
          <a
            href={whatsappLink(settings.whatsappPhone, questionText)}
            target='_blank'
            rel='noopener noreferrer'
            className='inline-flex items-center gap-2 rounded-md text-sm font-medium text-primary hover:underline'>
            <WhatsAppIcon className='h-4 w-4 text-whatsapp' />
            Dúvidas sobre este produto? Fale no WhatsApp
          </a>
        )}
      </div>

      {/* Mobile sticky add-to-cart bar */}
      <div className='fixed inset-x-0 bottom-0 z-30 border-t bg-background/95 px-4 py-3 shadow-[0_-4px_16px_rgba(0,0,0,0.06)] backdrop-blur md:hidden'>
        <div className='flex items-center gap-3'>
          <div className='min-w-0'>
            <p className='text-xs text-muted-foreground'>
              {quantity} {quantity === 1 ? 'unidade' : 'unidades'}
              {price.tier ? ` · ${price.tier.name}` : ''}
            </p>
            <p className='text-lg font-bold tabular-nums leading-tight'>{formatPrice(subtotal)}</p>
          </div>
          <Button
            size='lg'
            className='ml-auto flex-1'
            onClick={handleAddToCart}>
            <ShoppingCart aria-hidden='true' />
            Adicionar
          </Button>
        </div>
      </div>
    </div>
  )
}
