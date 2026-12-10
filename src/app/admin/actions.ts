'use server'

// Server actions for products: create, update, delete, and discard an uploaded image.
// Every action re-checks the admin session, validates the form (options, price tables, tubete, discounts),
// stores price = startingPrice(...) and revalidates the catalog cache. See docs/features/pricing.md.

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
import { MAX_IMAGES, isAllowedImageUrl, isBlobUrl } from '@/lib/images'
import {
  MAX_LENGTH_DISCOUNT,
  MAX_LENGTH_SURCHARGE,
  MAX_TIERS,
  PriceTier,
  duplicateOptions,
  parseLocaleNumber,
  parseSignedNumber,
  rollWeightKg,
  sortTiers,
  startingPrice
} from '@/lib/pricing'

export interface ProductFormValues {
  name: string
  description: string
  price: string
  category: string
  /** Photo URLs, cover first */
  images: string[]
  /** 'fixed' = one price per unit · 'weight' = price tables in R$/kg */
  priceMode: 'fixed' | 'weight'
  priceTiers: { name: string; pricePerKg: string; minQuantity: string }[]
  /** Tubete weight in kg, as typed ("0,15"), keyed by width option */
  tubeWeights: Record<string, string>
  /** Discount % as typed ("5"; "-10" = surcharge), keyed by length option */
  lengthDiscounts: Record<string, string>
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

function parseTiers(raw: ProductFormValues['priceTiers']): PriceTier[] | string {
  const tiers: PriceTier[] = []
  for (const [index, row] of (raw ?? []).entries()) {
    const name = String(row?.name ?? '').trim()
    const pricePerKg = parsePrice(String(row?.pricePerKg ?? ''))
    const minQuantity = index === 0 ? 1 : Math.floor(Number(String(row?.minQuantity ?? '').trim()))
    if (!name) return `Dê um nome para a tabela de preço ${index + 1} (ex: Varejo, Atacado).`
    if (!Number.isFinite(pricePerKg) || pricePerKg <= 0)
      return `Preço por kg inválido na tabela "${name}". Exemplo: 18,50`
    if (!Number.isFinite(minQuantity) || minQuantity < 1)
      return `Quantidade mínima inválida na tabela "${name}". Use um número inteiro, ex: 10`
    tiers.push({ name: name.slice(0, 40), pricePerKg, minQuantity })
  }
  if (tiers.length === 0) return 'Adicione pelo menos uma tabela de preço.'
  if (tiers.length > MAX_TIERS) return `No máximo ${MAX_TIERS} tabelas de preço.`
  const names = new Set(tiers.map((t) => t.name.toLowerCase()))
  if (names.size !== tiers.length) return 'Cada tabela de preço precisa ter um nome diferente.'
  const mins = new Set(tiers.map((t) => t.minQuantity))
  if (mins.size !== tiers.length) return 'Duas tabelas não podem começar na mesma quantidade.'
  return sortTiers(tiers)
}

function parse(values: ProductFormValues): ProductInput | string {
  const name = values.name?.trim()
  const description = values.description?.trim()
  const category = values.category?.trim()
  const images = (Array.isArray(values.images) ? values.images : [])
    .map((u) => String(u).trim())
    .filter(Boolean)
  const sizeOptions = splitOptions(values.sizeOptions)
  const weight = splitOptions(values.weight)
  const lengthOptions = splitOptions(values.lengthOptions)

  if (!name) return 'Informe o nome do produto.'
  if (!description) return 'Informe a descrição.'
  if (!category) return 'Informe a categoria.'
  if (images.length === 0) return 'Envie pelo menos uma foto do produto.'
  if (images.length > MAX_IMAGES) return `No máximo ${MAX_IMAGES} fotos por produto.`
  if (images.some((u) => !isAllowedImageUrl(u))) return 'Imagem inválida. Envie a foto novamente.'
  if (new Set(images).size !== images.length) return 'A mesma foto aparece duas vezes.'
  for (const [label, list] of [
    ['Larguras', sizeOptions],
    ['Gramaturas', weight],
    ['Metragens', lengthOptions]
  ] as const) {
    const dupes = duplicateOptions(list)
    if (dupes.length)
      return `Em ${label}, "${dupes.join('", "')}" aparece mais de uma vez. Remova a repetição.`
  }

  let price: number
  let priceTiers: PriceTier[] = []
  const tubeWeights: Record<string, number> = {}
  const lengthDiscounts: Record<string, number> = {}
  if (values.priceMode === 'weight') {
    const tiers = parseTiers(values.priceTiers)
    if (typeof tiers === 'string') return tiers
    priceTiers = tiers
    if (!sizeOptions.length || !weight.length || !lengthOptions.length)
      return 'Para calcular o preço por peso, preencha Tamanhos (larguras), Gramaturas e Metragens.'
    for (const size of sizeOptions)
      for (const w of weight)
        for (const length of lengthOptions)
          if (rollWeightKg({ size, weight: w, length }) === null)
            return `Não consegui calcular o peso de "${size} × ${length} × ${w}". Use valores como 70cm, 100mtrs e 20g/m².`
    for (const size of sizeOptions) {
      const raw = String(values.tubeWeights?.[size] ?? '').trim()
      if (!raw) continue
      const kg = parseLocaleNumber(raw)
      if (kg === null || kg > 50) return `Peso do tubete inválido para ${size}. Use kg, ex: 0,15`
      if (kg > 0) tubeWeights[size] = kg
    }
    for (const length of lengthOptions) {
      const raw = String(values.lengthDiscounts?.[length] ?? '')
        .replace('%', '')
        .trim()
      if (!raw) continue
      const pct = parseSignedNumber(raw)
      if (pct === null || pct > MAX_LENGTH_DISCOUNT || pct < -MAX_LENGTH_SURCHARGE)
        return `Desconto inválido para ${length}. Use de -${MAX_LENGTH_SURCHARGE} a ${MAX_LENGTH_DISCOUNT}, ex: 5 (desconto) ou -10 (10% mais caro)`
      if (pct !== 0) lengthDiscounts[length] = pct
    }
    // Stored as the "a partir de" price, used for listing and as a fallback
    price = startingPrice({
      price: 0,
      priceTiers,
      tubeWeights,
      lengthDiscounts,
      sizeOptions,
      weight,
      lengthOptions
    })
  } else {
    price = parsePrice(values.price)
    if (!Number.isFinite(price) || price <= 0) return 'Preço inválido. Exemplo: 45,90'
  }

  return {
    name,
    description,
    category,
    images,
    price,
    priceTiers,
    tubeWeights,
    lengthDiscounts,
    sizeOptions,
    weight,
    lengthOptions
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
    for (const url of existing.images) if (!product.images.includes(url)) await deleteImageIfUnused(url)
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
    for (const url of deleted.images) await deleteImageIfUnused(url)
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
