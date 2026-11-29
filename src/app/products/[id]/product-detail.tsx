'use client'

import Link from 'next/link'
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
import { formatPrice } from '@/lib/format'
import { whatsappLink } from '@/lib/whatsapp'

export function ProductDetail({ product }: { product: Product }) {
  const router = useRouter()
  const settings = useSettings()
  const addItem = useCartStore((state) => state.addItem)

  const [selectedSize, setSelectedSize] = useState<string>(product.sizeOptions?.[0] ?? '')
  const [selectedWeight, setSelectedWeight] = useState<string>(product.weight?.[0] ?? '')
  const [selectedLength, setSelectedLength] = useState<string>(product.lengthOptions?.[0] ?? '')
  const [quantity, setQuantity] = useState<number>(1)

  const subtotal = product.price * quantity

  const handleAddToCart = () => {
    const productCart: ProductCart = {
      id: product.id,
      name: product.name,
      description: product.description,
      price: product.price,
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
        <ProductImage
          src={product.imageUrl}
          alt={product.name}
          priority
          sizes='(min-width: 768px) 50vw, 100vw'
          className='aspect-square rounded-xl border shadow-sm'
          imageClassName='p-6'
        />
      </div>

      <div className='space-y-7'>
        <div className='space-y-3'>
          {product.category && <Badge variant='kraft'>{product.category}</Badge>}
          <h1 className='text-3xl font-bold leading-tight sm:text-4xl'>{product.name}</h1>
          <div className='flex items-baseline gap-2'>
            <span className='text-3xl font-bold tabular-nums text-primary'>{formatPrice(product.price)}</span>
            <span className='text-sm text-muted-foreground'>por unidade</span>
          </div>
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
              legend='Tamanho'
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
