import Image from 'next/image'
import { cn } from '@/lib/utils'

/**
 * Product photo in a fixed-ratio frame. Photos come in any orientation, so the whole image is shown (contain)
 * over a blurred, zoomed copy of itself that fills the frame. Both use the same URL, so it's fetched once.
 */
export function ProductImage({
  src,
  alt,
  sizes,
  priority = false,
  className,
  imageClassName
}: {
  src: string
  alt: string
  sizes: string
  priority?: boolean
  className?: string
  imageClassName?: string
}) {
  return (
    <div className={cn('relative overflow-hidden bg-muted', className)}>
      <Image
        src={src}
        alt=''
        aria-hidden='true'
        fill
        sizes={sizes}
        priority={priority}
        className='scale-125 object-cover opacity-70 blur-2xl'
      />
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        className={cn('object-contain drop-shadow-md', imageClassName)}
      />
    </div>
  )
}
