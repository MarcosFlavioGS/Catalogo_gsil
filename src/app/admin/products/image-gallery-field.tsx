'use client'

// Photo gallery field: up to MAX_IMAGES photos, resized in the browser to 1600px JPEG and uploaded
// straight to Vercel Blob (token from /api/upload). Photos can be reordered; the first is the cover.

import { useRef, useState } from 'react'
import Image from 'next/image'
import { upload } from '@vercel/blob/client'
import { ArrowLeft, ArrowRight, ImagePlus, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { MAX_IMAGES } from '@/lib/images'

const MAX_IMAGE_SIDE = 1600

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

/**
 * Product photo gallery: upload several photos (straight to Vercel Blob), reorder with arrows,
 * remove. The first photo is the cover. Reports uploads that were never saved via `onDiscard`
 * so the caller can delete them from Blob.
 */
export function ImageGalleryField({
  images,
  onChange,
  onUploaded,
  onRemoved,
  onError,
  onBusyChange
}: {
  images: string[]
  onChange: (images: string[]) => void
  /** Called with each new URL (to track not-yet-saved uploads) */
  onUploaded: (url: string) => void
  /** Called when a photo is taken out of the list */
  onRemoved: (url: string) => void
  onError: (message: string, unauthorized?: boolean) => void
  onBusyChange: (busy: boolean) => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [progress, setProgress] = useState<{ current: number; total: number; percent: number } | null>(null)
  const remaining = MAX_IMAGES - images.length

  const handleFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []).slice(0, remaining)
    if (inputRef.current) inputRef.current.value = ''
    if (files.length === 0) return

    onBusyChange(true)
    let current = images
    try {
      for (const [index, original] of files.entries()) {
        setProgress({ current: index + 1, total: files.length, percent: 0 })
        const file = await prepareImage(original)
        const blob = await upload(`products/${file.name}`, file, {
          access: 'public',
          handleUploadUrl: '/api/upload',
          onUploadProgress: ({ percentage }) =>
            setProgress({ current: index + 1, total: files.length, percent: Math.round(percentage) })
        })
        onUploaded(blob.url)
        current = [...current, blob.url]
        onChange(current)
      }
    } catch (err) {
      console.error('Erro ao enviar imagem:', err)
      const message = err instanceof Error ? err.message : ''
      if (/autorizado|401|token/i.test(message))
        onError('Sua sessão expirou. Entre novamente para enviar a foto.', true)
      else
        onError(
          'Não foi possível enviar a foto. Verifique a internet e se o arquivo é uma foto (JPG, PNG ou WebP) com até 20 MB.'
        )
    } finally {
      setProgress(null)
      onBusyChange(false)
    }
  }

  const move = (from: number, to: number) => {
    const next = [...images]
    const [item] = next.splice(from, 1)
    next.splice(to, 0, item)
    onChange(next)
  }

  const remove = (index: number) => {
    const url = images[index]
    onChange(images.filter((_, i) => i !== index))
    onRemoved(url)
  }

  return (
    <div className='space-y-3'>
      <Label>Fotos do produto</Label>
      <p className='text-sm text-muted-foreground'>
        A primeira foto é a capa. Use as setas para mudar a ordem. Até {MAX_IMAGES} fotos.
      </p>

      {images.length > 0 && (
        <ul className='grid grid-cols-2 gap-3 sm:grid-cols-4'>
          {images.map((url, index) => (
            <li
              key={url}
              className='overflow-hidden rounded-lg border bg-white'>
              <div className='relative aspect-square'>
                <Image
                  src={url}
                  alt={`Foto ${index + 1}`}
                  fill
                  sizes='200px'
                  className='object-contain p-2'
                />
                {index === 0 && (
                  <span className='absolute left-2 top-2 rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground'>
                    Capa
                  </span>
                )}
              </div>
              <div className='flex items-center justify-between border-t bg-muted/40 p-1'>
                <Button
                  type='button'
                  variant='ghost'
                  size='icon'
                  aria-label={`Mover foto ${index + 1} para a esquerda`}
                  disabled={index === 0 || progress !== null}
                  onClick={() => move(index, index - 1)}>
                  <ArrowLeft aria-hidden='true' />
                </Button>
                <Button
                  type='button'
                  variant='ghost'
                  size='icon'
                  aria-label={`Remover foto ${index + 1}`}
                  disabled={progress !== null}
                  className='text-destructive hover:bg-destructive/10 hover:text-destructive'
                  onClick={() => remove(index)}>
                  <X aria-hidden='true' />
                </Button>
                <Button
                  type='button'
                  variant='ghost'
                  size='icon'
                  aria-label={`Mover foto ${index + 1} para a direita`}
                  disabled={index === images.length - 1 || progress !== null}
                  onClick={() => move(index, index + 1)}>
                  <ArrowRight aria-hidden='true' />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <input
        ref={inputRef}
        type='file'
        accept='image/*'
        multiple
        className='hidden'
        onChange={handleFiles}
      />
      <Button
        type='button'
        variant='outline'
        size='lg'
        disabled={remaining <= 0 || progress !== null}
        onClick={() => inputRef.current?.click()}>
        <ImagePlus aria-hidden='true' />
        {progress
          ? `Enviando foto ${progress.current} de ${progress.total}… ${progress.percent}%`
          : remaining <= 0
            ? 'Limite de fotos atingido'
            : images.length
              ? 'Adicionar mais fotos'
              : 'Escolher fotos'}
      </Button>
    </div>
  )
}
