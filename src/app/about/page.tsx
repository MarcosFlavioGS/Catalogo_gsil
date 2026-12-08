// Public "Sobre nós" page. Texts come from the editable site settings (Admin → Textos do site).
import type { Metadata } from 'next'
import Link from 'next/link'
import Image from 'next/image'
import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { SiteShell } from '@/components/site-shell'
import { WhatsAppIcon } from '@/components/whatsapp'
import { getSettings } from '@/lib/settings'
import { whatsappLink } from '@/lib/whatsapp'

export const metadata: Metadata = { title: 'Sobre nós' }

export default async function AboutPage() {
  const settings = await getSettings()

  return (
    <SiteShell>
      <section className='bg-paper border-b'>
        <div className='container mx-auto px-4 py-12 sm:py-16'>
          <p className='mb-3 inline-flex items-center gap-2 text-sm font-semibold text-primary'>
            <span
              className='h-px w-8 bg-kraft'
              aria-hidden='true'
            />
            Sobre nós
          </p>
          <h1 className='max-w-3xl text-4xl font-bold leading-tight sm:text-5xl'>{settings.companyName}</h1>
          {settings.aboutIntro && (
            <p className='mt-4 max-w-2xl text-lg leading-relaxed text-muted-foreground sm:text-xl'>
              {settings.aboutIntro}
            </p>
          )}
        </div>
      </section>

      <section className='container mx-auto px-4 py-12 sm:py-16'>
        <div className='grid items-start gap-10 md:grid-cols-[1.4fr_1fr] lg:gap-16'>
          <div>
            <h2 className='mb-5 text-2xl font-bold sm:text-3xl'>Quem somos</h2>
            <div className='whitespace-pre-line text-base leading-relaxed text-muted-foreground sm:text-lg'>
              {settings.aboutText}
            </div>
            <div className='mt-8'>
              <Button
                asChild
                variant='outline'>
                <Link href='/'>
                  Conheça nossos produtos
                  <ArrowRight aria-hidden='true' />
                </Link>
              </Button>
            </div>
          </div>
          <div className='relative mx-auto aspect-[1191/640] w-full max-w-md overflow-hidden rounded-2xl border bg-white shadow-sm md:mt-12'>
            <Image
              src='/logo.jpg'
              alt={`Logotipo ${settings.companyName}`}
              fill
              sizes='(min-width: 768px) 448px, 100vw'
              className='object-contain'
            />
          </div>
        </div>
      </section>

      <section className='container mx-auto px-4 pb-16'>
        <div className='flex flex-col items-start gap-6 rounded-2xl bg-ink px-6 py-10 text-ink-foreground sm:px-10 md:flex-row md:items-center md:justify-between'>
          <div className='max-w-2xl'>
            <h2 className='text-2xl font-bold sm:text-3xl'>Vamos conversar?</h2>
            {settings.aboutCta && (
              <p className='mt-2 whitespace-pre-line leading-relaxed text-ink-foreground/80'>
                {settings.aboutCta}
              </p>
            )}
          </div>
          <div className='flex w-full flex-col gap-3 sm:w-auto sm:flex-row'>
            {settings.whatsappPhone && (
              <Button
                asChild
                size='lg'
                variant='whatsapp'>
                <a
                  href={whatsappLink(settings.whatsappPhone)}
                  target='_blank'
                  rel='noopener noreferrer'>
                  <WhatsAppIcon />
                  WhatsApp
                </a>
              </Button>
            )}
            <Button
              asChild
              size='lg'
              variant='kraft'>
              <Link href='/contact'>Entre em contato</Link>
            </Button>
          </div>
        </div>
      </section>
    </SiteShell>
  )
}
