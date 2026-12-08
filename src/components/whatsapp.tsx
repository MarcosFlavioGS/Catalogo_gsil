'use client'

// WhatsApp icon and the floating WhatsApp button.

import { useSettings } from '@/components/settings-provider'
import { whatsappLink } from '@/lib/whatsapp'
import { cn } from '@/lib/utils'

/** WhatsApp glyph (lucide-react has no brand icons). */
export function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox='0 0 24 24'
      fill='currentColor'
      aria-hidden='true'
      className={cn('h-5 w-5', className)}>
      <path d='M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.6-.92-2.2-.24-.58-.49-.5-.67-.5h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.07c.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.7.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35M12.04 21.5h-.01a9.4 9.4 0 0 1-4.8-1.32l-.35-.2-3.56.93.95-3.47-.22-.36a9.39 9.39 0 0 1-1.44-5.01c0-5.2 4.23-9.42 9.43-9.42 2.52 0 4.89.98 6.67 2.76a9.36 9.36 0 0 1 2.76 6.67c0 5.2-4.23 9.42-9.43 9.42M20.06 3.98A11.25 11.25 0 0 0 12.04.66C5.8.66.71 5.74.71 11.99c0 2 .52 3.95 1.52 5.66L.62 23.5l5.99-1.57a11.3 11.3 0 0 0 5.42 1.38h.01c6.24 0 11.33-5.08 11.33-11.33 0-3.03-1.18-5.87-3.31-8.01' />
    </svg>
  )
}

/** Floating "talk to us" button, bottom-right. `raised`: page has a mobile sticky bar, so show it on desktop only. */
export function WhatsAppFab({ raised = false }: { raised?: boolean }) {
  const settings = useSettings()
  if (!settings.whatsappPhone) return null

  return (
    <a
      href={whatsappLink(settings.whatsappPhone)}
      target='_blank'
      rel='noopener noreferrer'
      aria-label='Falar no WhatsApp'
      title='Falar no WhatsApp'
      className={cn(
        'fixed right-4 z-40 inline-flex h-14 w-14 items-center justify-center rounded-full bg-whatsapp text-whatsapp-foreground shadow-lg shadow-black/20 transition-transform hover:scale-105 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 md:bottom-6 md:right-6',
        raised ? 'bottom-4 hidden md:inline-flex' : 'bottom-4'
      )}>
      <WhatsAppIcon className='h-7 w-7' />
    </a>
  )
}
