// Product card in the catalog, showing "A partir de" when the price varies.
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { Product } from '@/types/product'
import { formatPrice } from '@/lib/format'
import { hasVariablePrice, startingPrice } from '@/lib/pricing'
import { ProductImage } from '@/components/product-image'

function optionSummary(product: Product): string {
  const parts: string[] = []
  const count = (n: number | undefined, one: string, many: string) => {
    if (n && n > 0) parts.push(`${n} ${n === 1 ? one : many}`)
  }
  count(product.sizeOptions?.length, 'tamanho', 'tamanhos')
  count(product.weight?.length, 'gramatura', 'gramaturas')
  count(product.lengthOptions?.length, 'metragem', 'metragens')
  return parts.join(' · ')
}

export function ProductCard({ product, priority = false }: { product: Product; priority?: boolean }) {
  const summary = optionSummary(product)
  const variable = hasVariablePrice(product)

  return (
    <article className='group relative flex h-full flex-col overflow-hidden rounded-xl border bg-card shadow-sm transition-[box-shadow,transform,border-color] duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 focus-within:ring-offset-background'>
      <div className='relative border-b'>
        <ProductImage
          src={product.imageUrl}
          alt={product.name}
          priority={priority}
          sizes='(min-width: 1280px) 400px, (min-width: 640px) 50vw, 100vw'
          className='aspect-[4/3]'
          imageClassName='p-3 transition-transform duration-300 group-hover:scale-[1.04]'
        />
        {product.category && (
          <span className='absolute left-3 top-3 rounded-full bg-background/90 px-2.5 py-1 text-xs font-semibold text-foreground shadow-sm ring-1 ring-border backdrop-blur'>
            {product.category}
          </span>
        )}
      </div>

      <div className='flex flex-1 flex-col gap-2 p-5'>
        <h3 className='text-lg font-semibold leading-snug'>
          <Link
            href={`/products/${product.id}`}
            className='outline-none after:absolute after:inset-0 after:content-[""]'>
            {product.name}
          </Link>
        </h3>
        {product.description && (
          <p className='line-clamp-2 text-sm leading-relaxed text-muted-foreground'>{product.description}</p>
        )}
        {summary && <p className='text-xs font-medium text-muted-foreground'>{summary}</p>}

        <div className='mt-auto flex items-end justify-between gap-3 pt-3'>
          <div>
            <span className='block text-xs text-muted-foreground'>
              {variable ? 'A partir de' : 'Preço unitário'}
            </span>
            <span className='text-xl font-bold tabular-nums text-primary'>
              {formatPrice(startingPrice(product))}
            </span>
          </div>
          <span
            aria-hidden='true'
            className='inline-flex items-center gap-1 text-sm font-semibold text-primary'>
            Ver detalhes
            <ArrowRight className='h-4 w-4 transition-transform group-hover:translate-x-0.5' />
          </span>
        </div>
      </div>
    </article>
  )
}
