// Product page (server): loads the product and related products, 404 when missing.
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ChevronRight } from 'lucide-react'
import { getProduct, getProducts } from '@/lib/db'
import { SiteShell } from '@/components/site-shell'
import { ProductCard } from '@/components/product-card'
import { ProductDetail } from './product-detail'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const product = await getProduct(id)
  return product ? { title: product.name, description: product.description } : {}
}

export default async function ProductDetailPage({ params }: Props) {
  const { id } = await params
  const [product, products] = await Promise.all([getProduct(id), getProducts()])
  if (!product) notFound()

  const others = products.filter((p) => p.id !== product.id)
  const related = [
    ...others.filter((p) => p.category === product.category),
    ...others.filter((p) => p.category !== product.category)
  ].slice(0, 3)

  return (
    <SiteShell fabRaised>
      <div className='container mx-auto px-4 pb-32 pt-6 md:pb-16'>
        <nav
          aria-label='Trilha de navegação'
          className='mb-6'>
          <ol className='flex flex-wrap items-center gap-1 text-sm text-muted-foreground'>
            <li>
              <Link
                href='/'
                className='rounded hover:text-foreground hover:underline'>
                Catálogo
              </Link>
            </li>
            {product.category && (
              <li className='flex items-center gap-1'>
                <ChevronRight
                  className='h-4 w-4'
                  aria-hidden='true'
                />
                {product.category}
              </li>
            )}
            <li
              aria-current='page'
              className='flex min-w-0 items-center gap-1 font-medium text-foreground'>
              <ChevronRight
                className='h-4 w-4 shrink-0 text-muted-foreground'
                aria-hidden='true'
              />
              <span className='truncate'>{product.name}</span>
            </li>
          </ol>
        </nav>

        <ProductDetail product={product} />

        {related.length > 0 && (
          <section
            aria-labelledby='relacionados'
            className='mt-16 border-t pt-10'>
            <h2
              id='relacionados'
              className='mb-6 text-2xl font-bold'>
              Veja também
            </h2>
            <ul className='grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6'>
              {related.map((p) => (
                <li key={p.id}>
                  <ProductCard product={p} />
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </SiteShell>
  )
}
