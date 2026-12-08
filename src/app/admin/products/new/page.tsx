// Admin → new product (ProductForm with weight pricing on by default).
import { getCategories } from '@/lib/db'
import { ProductForm } from '../product-form'

export const dynamic = 'force-dynamic'

export default async function NewProductPage() {
  const categories = await getCategories()

  return (
    <div className='container mx-auto px-4 py-8'>
      <h1 className='text-3xl font-bold mb-6'>Adicionar Novo Produto</h1>
      <ProductForm categories={categories} />
    </div>
  )
}
