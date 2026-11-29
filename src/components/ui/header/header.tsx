'use client'

import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { ExternalLink, Menu, ShoppingCart, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useSettings } from '@/components/settings-provider'
import useCartStore from '@/app/store'
import { cn } from '@/lib/utils'

const NAV_LINKS = [
  { href: '/', label: 'Catálogo' },
  { href: '/about', label: 'Sobre nós' },
  { href: '/contact', label: 'Contato' }
]

function isActive(pathname: string, href: string) {
  if (href === '/') return pathname === '/' || pathname === '/catalog' || pathname.startsWith('/products')
  return pathname.startsWith(href)
}

export function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const cartCount = useCartStore((state) => state.itemCount)
  const settings = useSettings()
  const pathname = usePathname() ?? '/'

  // Close the mobile menu whenever the route changes
  useEffect(() => setIsMenuOpen(false), [pathname])

  const cartLabel = cartCount === 1 ? 'Carrinho, 1 item' : `Carrinho, ${cartCount} itens`

  return (
    <header className='sticky top-0 z-40 border-b bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/75'>
      <a
        href='#conteudo'
        className='sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-2 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground'>
        Pular para o conteúdo
      </a>
      <div className='container mx-auto flex h-16 items-center gap-4 px-4'>
        <Link
          href='/'
          className='flex min-w-0 items-center gap-2.5 rounded-md'>
          <Image
            src='/logo.svg'
            alt=''
            width={36}
            height={36}
            className='h-9 w-9 shrink-0 rounded-md'
            priority
          />
          <span className='truncate text-lg font-bold tracking-tight text-foreground'>
            {settings.companyName}
          </span>
        </Link>

        <nav
          aria-label='Principal'
          className='ml-6 hidden items-center gap-1 md:flex'>
          {NAV_LINKS.map((link) => {
            const active = isActive(pathname, link.href)
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'relative rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-foreground',
                  active ? 'text-foreground' : 'text-muted-foreground',
                  active &&
                    'after:absolute after:inset-x-3 after:-bottom-[13px] after:h-0.5 after:rounded-full after:bg-kraft'
                )}>
                {link.label}
              </Link>
            )
          })}
        </nav>

        <div className='ml-auto flex items-center gap-2'>
          {settings.storeUrl && (
            <Button
              asChild
              variant='outline'
              className='hidden lg:inline-flex'>
              <a
                href={settings.storeUrl}
                target='_blank'
                rel='noopener noreferrer'>
                Loja virtual
                <ExternalLink aria-hidden='true' />
              </a>
            </Button>
          )}

          <Button
            variant='ghost'
            size='icon'
            className='relative'
            asChild>
            <Link
              href='/cart'
              aria-label={cartLabel}
              aria-current={pathname === '/cart' ? 'page' : undefined}>
              <ShoppingCart
                className='!size-5'
                aria-hidden='true'
              />
              {cartCount > 0 && (
                <span
                  aria-hidden='true'
                  className='absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-kraft px-1 text-[11px] font-bold leading-none text-kraft-foreground ring-2 ring-background'>
                  {cartCount > 99 ? '99+' : cartCount}
                </span>
              )}
            </Link>
          </Button>

          <Button
            variant='ghost'
            size='icon'
            className='md:hidden'
            aria-expanded={isMenuOpen}
            aria-controls='mobile-menu'
            aria-label={isMenuOpen ? 'Fechar menu' : 'Abrir menu'}
            onClick={() => setIsMenuOpen((open) => !open)}>
            {isMenuOpen ? <X className='!size-5' /> : <Menu className='!size-5' />}
          </Button>
        </div>
      </div>

      {isMenuOpen && (
        <nav
          id='mobile-menu'
          aria-label='Principal'
          className='border-t bg-background md:hidden'>
          <ul className='container mx-auto space-y-1 px-4 py-3'>
            {NAV_LINKS.map((link) => {
              const active = isActive(pathname, link.href)
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'flex min-h-11 items-center rounded-md px-3 text-base font-medium transition-colors hover:bg-accent',
                      active ? 'bg-accent text-foreground' : 'text-muted-foreground'
                    )}>
                    {link.label}
                  </Link>
                </li>
              )
            })}
            {settings.storeUrl && (
              <li>
                <a
                  href={settings.storeUrl}
                  target='_blank'
                  rel='noopener noreferrer'
                  className='flex min-h-11 items-center gap-2 rounded-md px-3 text-base font-medium text-muted-foreground hover:bg-accent'>
                  Loja virtual
                  <ExternalLink
                    className='h-4 w-4'
                    aria-hidden='true'
                  />
                </a>
              </li>
            )}
          </ul>
        </nav>
      )}
    </header>
  )
}
