import { notFound } from 'next/navigation'
import { getProduct } from '@/lib/db'
import { ProductDetail } from './product-detail'

export const dynamic = 'force-dynamic'

export default async function ProductDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const product = await getProduct(id)
  if (!product) notFound()

  return <ProductDetail product={product} />
}
