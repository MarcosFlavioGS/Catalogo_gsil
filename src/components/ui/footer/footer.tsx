'use client'

import Link from 'next/link'
import Image from 'next/image'
import { FunctionComponent } from 'react'
import { ExternalLink, Mail, MapPin } from 'lucide-react'
import { useSettings } from '@/components/settings-provider'
import { WhatsAppIcon } from '@/components/whatsapp'
import { whatsappLink } from '@/lib/whatsapp'
import { formatPhoneDisplay } from '@/lib/phone'
import { siteCredit } from '@/config/site-credit'

/** "Desenvolvido por <logo> <name>" — configured in src/config/site-credit.json. Links out only when a url is set. */
function DeveloperCredit() {
  if (!siteCredit) return null
  const content = (
    <>
      {siteCredit.label && <span>{siteCredit.label}</span>}
      {siteCredit.logoUrl && (
        <Image
          src={siteCredit.logoUrl}
          alt=''
          width={20}
          height={20}
          unoptimized
          className='h-5 w-5 rounded-sm object-contain'
        />
      )}
      <span className='font-semibold text-ink-foreground/85 group-hover:underline'>{siteCredit.name}</span>
    </>
  )
  if (!siteCredit.url) return <p className='inline-flex items-center gap-2'>{content}</p>
  return (
    <a
      href={siteCredit.url}
      target='_blank'
      rel='noopener'
      className='group inline-flex items-center gap-2 rounded-md hover:text-ink-foreground'>
      {content}
      <ExternalLink
        className='h-3 w-3'
        aria-hidden='true'
      />
      <span className='sr-only'>(abre em nova aba)</span>
    </a>
  )
}

const Footer: FunctionComponent = () => {
  const settings = useSettings()

  return (
    <footer
      id='footer'
      className='mt-auto bg-ink text-ink-foreground'>
      <div className='container mx-auto grid gap-10 px-4 py-12 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1.2fr]'>
        <div className='space-y-3'>
          <Link
            href='/'
            className='inline-flex items-center gap-2.5 rounded-md'>
            <Image
              src='/logo.svg'
              alt=''
              width={40}
              height={40}
              className='h-10 w-10 rounded-md ring-1 ring-white/10'
            />
            <span className='text-lg font-bold'>{settings.companyName}</span>
          </Link>
          {settings.catalogSubtitle && (
            <p className='max-w-xs text-sm leading-relaxed text-ink-foreground/75'>
              {settings.catalogSubtitle}
            </p>
          )}
        </div>

        <nav aria-label='Rodapé'>
          <h2 className='mb-3 text-xs font-semibold uppercase tracking-wider text-kraft'>Navegação</h2>
          <ul className='space-y-2 text-sm'>
            <li>
              <Link
                href='/'
                className='text-ink-foreground/80 hover:text-ink-foreground hover:underline'>
                Catálogo
              </Link>
            </li>
            <li>
              <Link
                href='/about'
                className='text-ink-foreground/80 hover:text-ink-foreground hover:underline'>
                Sobre nós
              </Link>
            </li>
            <li>
              <Link
                href='/contact'
                className='text-ink-foreground/80 hover:text-ink-foreground hover:underline'>
                Contato
              </Link>
            </li>
            <li>
              <Link
                href='/cart'
                className='text-ink-foreground/80 hover:text-ink-foreground hover:underline'>
                Carrinho
              </Link>
            </li>
            {settings.storeUrl && (
              <li>
                <a
                  href={settings.storeUrl}
                  target='_blank'
                  rel='noopener noreferrer'
                  className='inline-flex items-center gap-1.5 text-ink-foreground/80 hover:text-ink-foreground hover:underline'>
                  Loja virtual
                  <ExternalLink
                    className='h-3.5 w-3.5'
                    aria-hidden='true'
                  />
                </a>
              </li>
            )}
          </ul>
        </nav>

        <div>
          <h2 className='mb-3 text-xs font-semibold uppercase tracking-wider text-kraft'>Atendimento</h2>
          <ul className='space-y-3 text-sm'>
            {settings.whatsappPhone && (
              <li>
                <a
                  href={whatsappLink(settings.whatsappPhone)}
                  target='_blank'
                  rel='noopener noreferrer'
                  className='inline-flex items-center gap-2 text-ink-foreground/80 hover:text-ink-foreground hover:underline'>
                  <WhatsAppIcon className='h-4 w-4 shrink-0 text-kraft' />
                  {formatPhoneDisplay(settings.whatsappPhone)}
                </a>
              </li>
            )}
            {settings.email && (
              <li>
                <a
                  href={`mailto:${settings.email}`}
                  className='inline-flex items-center gap-2 break-all text-ink-foreground/80 hover:text-ink-foreground hover:underline'>
                  <Mail
                    className='h-4 w-4 shrink-0 text-kraft'
                    aria-hidden='true'
                  />
                  {settings.email}
                </a>
              </li>
            )}
            {settings.address && (
              <li className='flex gap-2 text-ink-foreground/80'>
                <MapPin
                  className='mt-0.5 h-4 w-4 shrink-0 text-kraft'
                  aria-hidden='true'
                />
                <address className='whitespace-pre-line not-italic'>{settings.address}</address>
              </li>
            )}
          </ul>
        </div>
      </div>

      <div className='border-t border-white/10'>
        <div className='container mx-auto flex flex-col gap-2 px-4 pb-24 pt-5 text-xs sm:pb-5 sm:pr-24 text-ink-foreground/65 sm:flex-row sm:items-center sm:justify-between'>
          <p>
            &copy; {new Date().getFullYear()} {settings.companyName}. Todos os direitos reservados.
          </p>
          {siteCredit && <DeveloperCredit />}
          <Link
            href='/admin'
            className='hover:text-ink-foreground hover:underline'>
            Área administrativa
          </Link>
        </div>
      </div>
    </footer>
  )
}

export default Footer
