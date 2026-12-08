// Public "Contato" page with WhatsApp, e-mail and address from site settings.
import type { Metadata } from 'next'
import { ExternalLink, Mail, MapPin } from 'lucide-react'
import { SiteShell } from '@/components/site-shell'
import { WhatsAppIcon } from '@/components/whatsapp'
import { getSettings } from '@/lib/settings'
import { whatsappLink } from '@/lib/whatsapp'
import { formatPhoneDisplay } from '@/lib/phone'
import { ContactForm } from './contact-form'

export const metadata: Metadata = { title: 'Contato' }

export default async function ContactPage() {
  const settings = await getSettings()

  const channelClass =
    'group flex items-start gap-4 rounded-xl border bg-card p-4 shadow-sm transition-colors hover:border-primary/40 hover:bg-accent/40'

  return (
    <SiteShell whatsappFab={false}>
      <section className='bg-paper border-b'>
        <div className='container mx-auto px-4 py-12 sm:py-16'>
          <p className='mb-3 inline-flex items-center gap-2 text-sm font-semibold text-primary'>
            <span
              className='h-px w-8 bg-kraft'
              aria-hidden='true'
            />
            {settings.companyName}
          </p>
          <h1 className='text-4xl font-bold sm:text-5xl'>Contato</h1>
          {settings.contactIntro && (
            <p className='mt-4 max-w-2xl whitespace-pre-line text-lg leading-relaxed text-muted-foreground'>
              {settings.contactIntro}
            </p>
          )}
        </div>
      </section>

      <section className='container mx-auto px-4 py-10 sm:py-14'>
        <div className='grid gap-8 lg:grid-cols-[1fr_1.4fr]'>
          <div className='space-y-3'>
            <h2 className='mb-1 text-lg font-semibold'>Canais de atendimento</h2>

            {settings.whatsappPhone && (
              <a
                href={whatsappLink(settings.whatsappPhone)}
                target='_blank'
                rel='noopener noreferrer'
                className={channelClass}>
                <span className='flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-whatsapp text-whatsapp-foreground'>
                  <WhatsAppIcon />
                </span>
                <span>
                  <span className='block text-sm text-muted-foreground'>WhatsApp</span>
                  <span className='block font-semibold'>{formatPhoneDisplay(settings.whatsappPhone)}</span>
                  <span className='mt-0.5 block text-sm font-medium text-primary group-hover:underline'>
                    Iniciar conversa
                  </span>
                </span>
              </a>
            )}

            {settings.email && (
              <a
                href={`mailto:${settings.email}`}
                className={channelClass}>
                <span className='flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-accent text-primary'>
                  <Mail
                    className='h-5 w-5'
                    aria-hidden='true'
                  />
                </span>
                <span className='min-w-0'>
                  <span className='block text-sm text-muted-foreground'>E-mail</span>
                  <span className='block break-all font-semibold'>{settings.email}</span>
                </span>
              </a>
            )}

            {settings.address && (
              <div className='flex items-start gap-4 rounded-xl border bg-card p-4 shadow-sm'>
                <span className='flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-accent text-primary'>
                  <MapPin
                    className='h-5 w-5'
                    aria-hidden='true'
                  />
                </span>
                <span>
                  <span className='block text-sm text-muted-foreground'>Endereço</span>
                  <address className='whitespace-pre-line font-semibold not-italic'>
                    {settings.address}
                  </address>
                </span>
              </div>
            )}

            {settings.storeUrl && (
              <a
                href={settings.storeUrl}
                target='_blank'
                rel='noopener noreferrer'
                className={channelClass}>
                <span className='flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-accent text-primary'>
                  <ExternalLink
                    className='h-5 w-5'
                    aria-hidden='true'
                  />
                </span>
                <span className='min-w-0'>
                  <span className='block text-sm text-muted-foreground'>Loja virtual</span>
                  <span className='block break-all font-semibold'>
                    {settings.storeUrl.replace(/^https?:\/\//, '')}
                  </span>
                </span>
              </a>
            )}
          </div>

          <ContactForm />
        </div>
      </section>
    </SiteShell>
  )
}
