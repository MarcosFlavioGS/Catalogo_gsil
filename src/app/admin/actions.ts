'use server'

import { revalidatePath, revalidateTag } from 'next/cache'
import { del } from '@vercel/blob'
import {
  PRODUCTS_CACHE_TAG,
  ProductInput,
  deleteProductRow,
  findProductUncached,
  insertProduct,
  isImageInUse,
  updateProductRow
} from '@/lib/db'
import { isAdmin } from '@/lib/session'
import { parsePrice, splitOptions } from '@/lib/format'
import { isAllowedImageUrl, isBlobUrl } from '@/lib/images'

export interface ProductFormValues {
  name: string
  description: string
  price: string
  category: string
  imageUrl: string
  sizeOptions: string
  weight: string
  lengthOptions: string
}

export type ActionResult = { ok: true } | { ok: false; error: string; unauthorized?: boolean }

const UNAUTHORIZED: ActionResult = {
  ok: false,
  unauthorized: true,
  error: 'Sua sessão expirou. Entre novamente para salvar.'
}

const FAILED: ActionResult = {
  ok: false,
  error: 'Não foi possível salvar agora. Verifique a internet e tente novamente.'
}

function parse(values: ProductFormValues): ProductInput | string {
  const name = values.name?.trim()
  const description = values.description?.trim()
  const category = values.category?.trim()
  const imageUrl = values.imageUrl?.trim()
  const price = parsePrice(values.price)

  if (!name) return 'Informe o nome do produto.'
  if (!description) return 'Informe a descrição.'
  if (!category) return 'Informe a categoria.'
  if (!imageUrl) return 'Envie uma foto do produto.'
  if (!isAllowedImageUrl(imageUrl)) return 'Imagem inválida. Envie a foto novamente.'
  if (!Number.isFinite(price) || price <= 0) return 'Preço inválido. Exemplo: 45,90'

  return {
    name,
    description,
    category,
    imageUrl,
    price,
    sizeOptions: splitOptions(values.sizeOptions),
    weight: splitOptions(values.weight),
    lengthOptions: splitOptions(values.lengthOptions)
  }
}

// Deletes a blob we uploaded, unless some product still points to it.
async function deleteImageIfUnused(url: string | undefined) {
  if (!url || !isBlobUrl(url)) return
  try {
    if (await isImageInUse(url)) return
    await del(url)
  } catch (error) {
    console.error('Falha ao remover imagem:', error)
  }
}

function refresh() {
  revalidateTag(PRODUCTS_CACHE_TAG)
  revalidatePath('/', 'layout')
}

export async function createProduct(values: ProductFormValues): Promise<ActionResult> {
  if (!(await isAdmin())) return UNAUTHORIZED
  const product = parse(values)
  if (typeof product === 'string') return { ok: false, error: product }

  try {
    await insertProduct(crypto.randomUUID(), product)
  } catch (error) {
    console.error('Erro ao criar produto:', error)
    return FAILED
  }
  refresh()
  return { ok: true }
}

export async function updateProduct(id: string, values: ProductFormValues): Promise<ActionResult> {
  if (!(await isAdmin())) return UNAUTHORIZED
  const product = parse(values)
  if (typeof product === 'string') return { ok: false, error: product }

  try {
    const existing = await findProductUncached(id)
    if (!existing) return { ok: false, error: 'Produto não encontrado. Talvez já tenha sido excluído.' }

    await updateProductRow(id, product)
    if (existing.imageUrl !== product.imageUrl) await deleteImageIfUnused(existing.imageUrl)
  } catch (error) {
    console.error('Erro ao atualizar produto:', error)
    return FAILED
  }
  refresh()
  return { ok: true }
}

export async function deleteProduct(id: string): Promise<ActionResult> {
  if (!(await isAdmin())) return UNAUTHORIZED

  try {
    const deleted = await deleteProductRow(id)
    if (!deleted) return { ok: false, error: 'Produto não encontrado. Talvez já tenha sido excluído.' }
    await deleteImageIfUnused(deleted.imageUrl)
  } catch (error) {
    console.error('Erro ao excluir produto:', error)
    return { ok: false, error: 'Não foi possível excluir agora. Tente novamente.' }
  }
  refresh()
  return { ok: true }
}

/** Removes an image uploaded in the form but never saved (photo replaced before saving, or form cancelled). */
export async function discardUpload(url: string): Promise<void> {
  if (!(await isAdmin())) return
  await deleteImageIfUnused(url)
}
