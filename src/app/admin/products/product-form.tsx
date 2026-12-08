'use client'

// Create/edit product form shared by the new and edit pages. Holds the form state, warns about
// duplicated options and submits to createProduct/updateProduct.

import { useEffect, useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Product } from '@/types/product'
import { priceToInput, splitOptions } from '@/lib/format'
import { duplicateOptions } from '@/lib/pricing'
import { ProductFormValues, createProduct, discardUpload, updateProduct } from '../actions'
import { ImageGalleryField } from './image-gallery-field'
import { PriceTiersField } from './price-tiers-field'

/** { "70cm": 0.15 } → { "70cm": "0,15" } for the inputs */
function toText(map: Record<string, number> | undefined): Record<string, string> {
  return Object.fromEntries(
    Object.entries(map ?? {}).map(([k, v]) => [k, v.toLocaleString('pt-BR', { maximumFractionDigits: 3 })])
  )
}

function toFormValues(product?: Product): ProductFormValues {
  const tiers = product?.priceTiers ?? []
  return {
    name: product?.name ?? '',
    description: product?.description ?? '',
    price: product && !tiers.length ? priceToInput(product.price) : '',
    category: product?.category ?? '',
    images: product?.images ?? [],
    // New products start with price tables (how the store prices paper); existing fixed-price ones stay fixed
    priceMode: tiers.length || !product ? 'weight' : 'fixed',
    priceTiers: tiers.length
      ? tiers.map((t) => ({
          name: t.name,
          pricePerKg: priceToInput(t.pricePerKg),
          minQuantity: String(t.minQuantity)
        }))
      : [{ name: 'Varejo', pricePerKg: '', minQuantity: '1' }],
    sizeOptions: product?.sizeOptions?.join('\n') ?? '',
    weight: product?.weight?.join('\n') ?? '',
    lengthOptions: product?.lengthOptions?.join('\n') ?? '',
    tubeWeights: toText(product?.tubeWeights),
    lengthDiscounts: toText(product?.lengthDiscounts)
  }
}

function OptionsField({
  id,
  label,
  help,
  placeholder,
  value,
  onChange
}: {
  id: 'sizeOptions' | 'weight' | 'lengthOptions'
  label: string
  help?: string
  placeholder: string
  value: string
  onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void
}) {
  const options = splitOptions(value)
  const dupes = duplicateOptions(options)
  return (
    <div className='space-y-2'>
      <Label htmlFor={id}>{label}</Label>
      {help && <p className='text-sm text-muted-foreground'>{help}</p>}
      <Textarea
        id={id}
        name={id}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        rows={3}
      />
      {options.length > 0 && (
        <div className='flex flex-wrap gap-2'>
          {options.map((option, i) => (
            <Badge
              key={i}
              variant='secondary'>
              {option}
            </Badge>
          ))}
        </div>
      )}
      {dupes.length > 0 && (
        <p
          role='alert'
          className='text-sm text-destructive'>
          &quot;{dupes.join('", "')}&quot; aparece mais de uma vez. Remova a repetição.
        </p>
      )}
    </div>
  )
}

export function ProductForm({ product, categories }: { product?: Product; categories: string[] }) {
  const router = useRouter()
  const [values, setValues] = useState<ProductFormValues>(() => toFormValues(product))
  const [isDirty, setIsDirty] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [error, setError] = useState<{ message: string; unauthorized?: boolean } | null>(null)
  const [isSaving, startSaving] = useTransition()
  // Photos uploaded in this form session but not saved yet: deleted from Blob if removed or cancelled
  const unsavedUploads = useRef(new Set<string>())
  const isEdit = Boolean(product)

  useEffect(() => {
    if (!isDirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [isDirty])

  const set = <K extends keyof ProductFormValues>(key: K, value: ProductFormValues[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }))
    setIsDirty(true)
    setError(null)
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    set(e.target.name as 'name', e.target.value)

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError(null)
    if (values.images.length === 0) {
      setError({ message: 'Envie pelo menos uma foto do produto antes de salvar.' })
      return
    }

    startSaving(async () => {
      try {
        const result = product ? await updateProduct(product.id, values) : await createProduct(values)
        if (!result.ok) {
          setError({ message: result.error, unauthorized: result.unauthorized })
          return
        }
        unsavedUploads.current.clear()
        setIsDirty(false)
        router.push('/admin?saved=1')
        router.refresh()
      } catch (err) {
        console.error('Erro ao salvar produto:', err)
        setError({ message: 'Não foi possível salvar agora. Verifique a internet e tente novamente.' })
      }
    })
  }

  const handleCancel = () => {
    if (isDirty && !confirm('Descartar as alterações deste produto?')) return
    for (const url of unsavedUploads.current) void discardUpload(url)
    unsavedUploads.current.clear()
    setIsDirty(false)
    router.push('/admin')
  }

  return (
    <form
      onSubmit={handleSubmit}
      className='max-w-3xl space-y-8'>
      <section className='space-y-6'>
        <div className='space-y-2'>
          <Label htmlFor='name'>Nome do Produto</Label>
          <Input
            id='name'
            name='name'
            value={values.name}
            onChange={handleChange}
            required
          />
        </div>

        <div className='space-y-2'>
          <Label htmlFor='description'>Descrição</Label>
          <Textarea
            id='description'
            name='description'
            value={values.description}
            onChange={handleChange}
            required
          />
        </div>

        <div className='space-y-2 sm:max-w-sm'>
          <Label htmlFor='category'>Categoria</Label>
          <Input
            id='category'
            name='category'
            list='category-options'
            value={values.category}
            onChange={handleChange}
            autoComplete='off'
            required
          />
          <datalist id='category-options'>
            {categories.map((category) => (
              <option
                key={category}
                value={category}
              />
            ))}
          </datalist>
        </div>
      </section>

      <section className='border-t pt-8'>
        <ImageGalleryField
          images={values.images}
          onChange={(images) => set('images', images)}
          onUploaded={(url) => unsavedUploads.current.add(url)}
          onRemoved={(url) => {
            // Saved photos are only deleted from storage when the product is saved
            if (unsavedUploads.current.delete(url)) void discardUpload(url)
          }}
          onError={(message, unauthorized) => setError({ message, unauthorized })}
          onBusyChange={setIsUploading}
        />
      </section>

      <section className='space-y-6 border-t pt-8'>
        <div>
          <h2 className='text-xl font-semibold'>Opções</h2>
          <p className='text-sm text-muted-foreground'>
            Escreva <strong>uma opção por linha</strong>. Deixe em branco o que não se aplica ao produto.
          </p>
        </div>
        <OptionsField
          id='sizeOptions'
          label='Larguras (tamanhos)'
          placeholder={'50cm\n70cm\n120cm'}
          value={values.sizeOptions}
          onChange={handleChange}
        />
        <OptionsField
          id='weight'
          label='Gramaturas'
          placeholder={'20g/m²\n35g/m²'}
          value={values.weight}
          onChange={handleChange}
        />
        <OptionsField
          id='lengthOptions'
          label='Metragens'
          placeholder={'100m\n200m'}
          value={values.lengthOptions}
          onChange={handleChange}
        />
      </section>

      <section className='space-y-5 border-t pt-8'>
        <h2 className='text-xl font-semibold'>Preço</h2>
        <fieldset className='grid gap-3 sm:grid-cols-2'>
          <legend className='sr-only'>Como calcular o preço</legend>
          {(
            [
              ['weight', 'Calculado pelo peso', 'Tabelas como Varejo e Atacado, em R$ por kg'],
              ['fixed', 'Preço fixo', 'O mesmo preço para qualquer opção']
            ] as const
          ).map(([mode, title, help]) => (
            <label
              key={mode}
              className={`flex cursor-pointer gap-3 rounded-lg border p-4 ${values.priceMode === mode ? 'border-primary ring-1 ring-primary' : ''}`}>
              <input
                type='radio'
                name='priceMode'
                value={mode}
                checked={values.priceMode === mode}
                onChange={() => set('priceMode', mode)}
                className='mt-1'
              />
              <span>
                <span className='block font-medium'>{title}</span>
                <span className='block text-sm text-muted-foreground'>{help}</span>
              </span>
            </label>
          ))}
        </fieldset>

        {values.priceMode === 'fixed' ? (
          <div className='space-y-2 sm:max-w-xs'>
            <Label htmlFor='price'>Preço por unidade (R$)</Label>
            <Input
              id='price'
              name='price'
              type='text'
              inputMode='decimal'
              placeholder='Ex: 45,90'
              value={values.price}
              onChange={handleChange}
              required
            />
          </div>
        ) : (
          <PriceTiersField
            rows={values.priceTiers}
            onChange={(rows) => set('priceTiers', rows)}
            tubeWeights={values.tubeWeights}
            onTubeWeightsChange={(v) => set('tubeWeights', v)}
            lengthDiscounts={values.lengthDiscounts}
            onLengthDiscountsChange={(v) => set('lengthDiscounts', v)}
            sizeOptions={values.sizeOptions}
            weightOptions={values.weight}
            lengthOptions={values.lengthOptions}
          />
        )}
      </section>

      {error && (
        <div
          role='alert'
          className='rounded-md border border-destructive bg-destructive/10 p-4 text-sm text-destructive'>
          <p>{error.message}</p>
          {error.unauthorized && (
            <p className='mt-2'>
              <a
                href='/login'
                target='_blank'
                rel='noopener'
                className='font-semibold underline'>
                Entrar novamente (abre em outra aba)
              </a>{' '}
              e depois volte aqui e clique em salvar de novo. Nada do que você digitou será perdido.
            </p>
          )}
        </div>
      )}

      <div className='flex flex-col-reverse gap-4 border-t pt-6 sm:flex-row'>
        <Button
          type='button'
          variant='outline'
          size='lg'
          onClick={handleCancel}>
          Cancelar
        </Button>
        <Button
          type='submit'
          size='lg'
          disabled={isSaving || isUploading}>
          {isSaving ? 'Salvando...' : isEdit ? 'Salvar Alterações' : 'Adicionar Produto'}
        </Button>
      </div>
    </form>
  )
}
