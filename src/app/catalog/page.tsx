import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import Image from 'next/image'
import { getProducts } from '@/lib/db'
import { getSettings } from '@/lib/settings'
import { Badge } from '@/components/ui/badge'
import Link from 'next/link'
import { Header } from '@/components/ui/header/header'
import Footer from '@/components/ui/footer/footer'

// Rendered per request, but product data comes from a cache that is cleared whenever the admin saves.
export const dynamic = 'force-dynamic'

export default async function CatalogPage() {
  const [products, settings] = await Promise.all([getProducts(), getSettings()])

  return (
    <>
      <Header />
      <div className='container mx-auto px-4 py-8'>
        <div className='text-center mb-12'>
          <h1 className='text-4xl font-bold mb-4'>{settings.catalogTitle}</h1>
          <p className='text-muted-foreground'>{settings.catalogSubtitle}</p>
        </div>

        <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8'>
          {products.map((product) => (
            <Card
              key={product.id}
              className='hover:shadow-lg transition-shadow'>
              <div className='relative h-64'>
                <Link href={'/products/' + product.id}>
                  <Image
                    src={product.imageUrl}
                    alt={product.name}
                    fill
                    className='object-contain object-center rounded-t-lg'
                  />
                </Link>
              </div>
              <div className='p-6'>
                <div className='flex justify-between items-start mb-4'>
                  <h3 className='text-xl font-semibold'>{product.name}</h3>
                  <Badge variant='outline'>{product.category}</Badge>
                </div>
                <p className='text-muted-foreground mb-4'>{product.description}</p>

                <div className='space-y-2 mb-4'>
                  {product.weight && product.weight.length > 0 && (
                    <div className='text-sm'>
                      <span className='font-medium'>Gramaturas: </span>
                      {product.weight.join(', ')}
                    </div>
                  )}
                </div>

                <div className='flex justify-between items-center mt-4'>
                  <Link
                    href={`/products/${product.id}`}
                    passHref>
                    <Button>Ver Detalhes</Button>
                  </Link>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>

      <Footer />
    </>
  )
}
