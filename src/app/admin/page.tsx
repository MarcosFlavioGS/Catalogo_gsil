// Admin home: product list with edit/delete links.
import Image from 'next/image'
import Link from 'next/link'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { getProducts } from '@/lib/db'
import { formatPrice } from '@/lib/format'
import { DeleteProductButton } from './delete-product-button'

export const dynamic = 'force-dynamic'

export default async function AdminProductsPage({
  searchParams
}: {
  searchParams: Promise<{ saved?: string }>
}) {
  const [products, { saved }] = await Promise.all([getProducts(), searchParams])

  return (
    <div className='container mx-auto px-4 py-8'>
      <h1 className='text-3xl font-bold mb-6'>Produtos ({products.length})</h1>

      {saved && (
        <div
          role='status'
          className='mb-6 rounded-md border border-green-600 bg-green-50 p-4 text-green-800'>
          Produto salvo com sucesso! Ele já aparece no catálogo.
        </div>
      )}

      {products.length === 0 ? (
        <div className='text-center py-12 space-y-4'>
          <p className='text-muted-foreground'>Nenhum produto cadastrado ainda.</p>
          <Button asChild>
            <Link href='/admin/products/new'>Cadastrar primeiro produto</Link>
          </Button>
        </div>
      ) : (
        <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'>
          {products.map((product) => (
            <Card
              key={product.id}
              className='overflow-hidden'>
              <div className='relative h-48'>
                <Image
                  src={product.imageUrl}
                  alt={product.name}
                  fill
                  className='object-contain p-4'
                />
              </div>
              <CardContent className='p-4'>
                <div className='flex justify-between items-start mb-2 gap-2'>
                  <h3 className='text-lg font-semibold'>{product.name}</h3>
                  <Badge variant='outline'>{product.category}</Badge>
                </div>
                <p className='text-sm text-muted-foreground mb-4 line-clamp-2'>{product.description}</p>
                <div className='flex flex-wrap justify-between items-center gap-2'>
                  <p className='font-medium'>{formatPrice(product.price)}</p>
                  <div className='flex gap-2'>
                    <Button
                      asChild
                      size='default'
                      variant='outline'>
                      <Link href={`/admin/products/${product.id}/edit`}>Editar</Link>
                    </Button>
                    <DeleteProductButton
                      id={product.id}
                      name={product.name}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
