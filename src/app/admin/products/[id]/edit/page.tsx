// Admin → edit an existing product (reuses ProductForm).
import { notFound } from 'next/navigation'
import { findProductUncached, getCategories } from '@/lib/db'
import { ProductForm } from '../../product-form'

export const dynamic = 'force-dynamic'

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [product, categories] = await Promise.all([findProductUncached(id), getCategories()])
  if (!product) notFound()

  return (
    <div className='container mx-auto px-4 py-8'>
      <h1 className='text-3xl font-bold mb-6'>Editar Produto</h1>
      <ProductForm
        product={product}
        categories={categories}
      />
    </div>
  )
}
