'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { upload } from '@vercel/blob/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Product } from '@/types/product'
import { priceToInput, splitOptions } from '@/lib/format'
import { ProductFormValues, createProduct, discardUpload, updateProduct } from '../actions'

const MAX_IMAGE_SIDE = 1600

function toFormValues(product?: Product): ProductFormValues {
  return {
    name: product?.name ?? '',
    description: product?.description ?? '',
    price: product ? priceToInput(product.price) : '',
    category: product?.category ?? '',
    imageUrl: product?.imageUrl ?? '',
    sizeOptions: product?.sizeOptions?.join('\n') ?? '',
    weight: product?.weight?.join('\n') ?? '',
    lengthOptions: product?.lengthOptions?.join('\n') ?? ''
  }
}

// Shrinks big phone photos to a web-friendly JPEG before upload (faster on mobile data).
// Falls back to the original file if the browser can't decode it.
async function prepareImage(file: File): Promise<File> {
  try {
    const bitmap = await createImageBitmap(file)
    const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(bitmap.width, bitmap.height))
    const webFriendly = ['image/jpeg', 'image/png', 'image/webp'].includes(file.type)
    if (scale === 1 && file.size < 1_500_000 && webFriendly) return file

    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bitmap.width * scale)
    canvas.height = Math.round(bitmap.height * scale)
    const ctx = canvas.getContext('2d')
    if (!ctx) return file
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85))
    if (!blob) return file
    const baseName = file.name.replace(/\.[^.]+$/, '') || 'foto'
    return new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' })
  } catch {
    return file
  }
}

function OptionsField({
  id,
  label,
  placeholder,
  value,
  onChange
}: {
  id: keyof ProductFormValues
  label: string
  placeholder: string
  value: string
  onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void
}) {
  const options = splitOptions(value)
  return (
    <div className='space-y-2'>
      <Label htmlFor={id}>{label}</Label>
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
    </div>
  )
}

export function ProductForm({ product, categories }: { product?: Product; categories: string[] }) {
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [values, setValues] = useState<ProductFormValues>(() => toFormValues(product))
  const [isDirty, setIsDirty] = useState(false)
  const [uploadProgress, setUploadProgress] = useState<number | null>(null)
  const [error, setError] = useState<{ message: string; unauthorized?: boolean } | null>(null)
  const [isSaving, startSaving] = useTransition()
  // Image uploaded in this form session but not saved yet (deleted again if replaced or cancelled)
  const unsavedUpload = useRef<string | null>(null)
  const isEdit = Boolean(product)
  const isUploading = uploadProgress !== null

  useEffect(() => {
    if (!isDirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [isDirty])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setValues((prev) => ({ ...prev, [name]: value }))
    setIsDirty(true)
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const original = e.target.files?.[0]
    if (!original) return

    setError(null)
    setUploadProgress(0)
    try {
      const file = await prepareImage(original)
      const blob = await upload(`products/${file.name}`, file, {
        access: 'public',
        handleUploadUrl: '/api/upload',
        onUploadProgress: ({ percentage }) => setUploadProgress(Math.round(percentage))
      })
      if (unsavedUpload.current) void discardUpload(unsavedUpload.current)
      unsavedUpload.current = blob.url
      setValues((prev) => ({ ...prev, imageUrl: blob.url }))
      setIsDirty(true)
    } catch (err) {
      console.error('Erro ao enviar imagem:', err)
      const message = err instanceof Error ? err.message : ''
      setError(
        /autorizado|401|token/i.test(message)
          ? { message: 'Sua sessão expirou. Entre novamente para enviar a foto.', unauthorized: true }
          : {
              message:
                'Não foi possível enviar a foto. Verifique a internet e se o arquivo é uma foto (JPG, PNG ou WebP) com até 20 MB.'
            }
      )
    } finally {
      setUploadProgress(null)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError(null)
    if (!values.imageUrl) {
      setError({ message: 'Envie uma foto do produto antes de salvar.' })
      return
    }

    startSaving(async () => {
      try {
        const result = product ? await updateProduct(product.id, values) : await createProduct(values)
        if (!result.ok) {
          setError({ message: result.error, unauthorized: result.unauthorized })
          return
        }
        unsavedUpload.current = null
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
    if (unsavedUpload.current) void discardUpload(unsavedUpload.current)
    setIsDirty(false)
    router.push('/admin')
  }

  return (
    <form
      onSubmit={handleSubmit}
      className='space-y-6 max-w-2xl'>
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

      <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
        <div className='space-y-2'>
          <Label htmlFor='price'>Preço (R$)</Label>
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

        <div className='space-y-2'>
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
      </div>

      <div className='space-y-2'>
        <Label>Foto do Produto</Label>
        <div className='flex flex-col gap-4'>
          <input
            type='file'
            ref={fileInputRef}
            onChange={handleFileChange}
            accept='image/*'
            className='hidden'
          />

          <div>
            <Button
              type='button'
              variant='outline'
              size='lg'
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading || isSaving}>
              {isUploading
                ? `Enviando foto... ${uploadProgress}%`
                : values.imageUrl
                  ? 'Trocar Foto'
                  : 'Escolher Foto'}
            </Button>
          </div>

          {values.imageUrl && (
            <div className='relative h-48 w-48 border rounded-md overflow-hidden'>
              <Image
                src={values.imageUrl}
                alt='Pré-visualização'
                fill
                className='object-contain'
              />
            </div>
          )}
        </div>
      </div>

      <p className='text-sm text-muted-foreground'>
        Nas opções abaixo, escreva <strong>uma opção por linha</strong>. Deixe em branco o que não se aplica
        ao produto.
      </p>

      <OptionsField
        id='sizeOptions'
        label='Tamanhos'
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

      <div className='flex flex-col-reverse sm:flex-row gap-4'>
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
