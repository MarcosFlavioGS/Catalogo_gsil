// Public catalog page (also rendered at "/"). Reads products and settings through the cache.
import Link from 'next/link'
import { ArrowDown, ClipboardList, ShoppingCart, Send } from 'lucide-react'
import { getProducts } from '@/lib/db'
import { getSettings } from '@/lib/settings'
import { whatsappLink } from '@/lib/whatsapp'
import { Button } from '@/components/ui/button'
import { SiteShell } from '@/components/site-shell'
import { WhatsAppIcon } from '@/components/whatsapp'
import { ProductImage } from '@/components/product-image'
import { CatalogBrowser } from './catalog-browser'

// Rendered per request, but product data comes from a cache that is cleared whenever the admin saves.
export const dynamic = 'force-dynamic'

const STEPS = [
  {
    icon: ClipboardList,
    title: 'Escolha os produtos',
    text: 'Selecione tamanho, gramatura, metragem e quantidade.'
  },
  { icon: ShoppingCart, title: 'Monte seu carrinho', text: 'Revise os itens e o total estimado do pedido.' },
  { icon: Send, title: 'Envie pelo WhatsApp', text: 'O pedido vai pronto na mensagem para nossa equipe.' }
]

export default async function CatalogPage() {
  const [products, settings] = await Promise.all([getProducts(), getSettings()])
  const heroImages = products.filter((p) => p.imageUrl).slice(0, 3)

  return (
    <SiteShell>
      <section className='bg-paper border-b'>
        <div className='container mx-auto px-4 py-12 sm:py-16 lg:py-20'>
          <div className='grid items-center gap-10 lg:grid-cols-[1.25fr_1fr]'>
            <div className='max-w-3xl'>
              <p className='mb-3 inline-flex items-center gap-2 text-sm font-semibold text-primary'>
                <span
                  className='h-px w-8 bg-kraft'
                  aria-hidden='true'
                />
                {settings.companyName}
              </p>
              <h1 className='text-4xl font-bold leading-[1.1] sm:text-5xl lg:text-6xl'>
                {settings.catalogTitle}
              </h1>
              {settings.catalogSubtitle && (
                <p className='mt-4 max-w-2xl text-lg leading-relaxed text-muted-foreground sm:text-xl'>
                  {settings.catalogSubtitle}
                </p>
              )}
              <div className='mt-8 flex flex-col gap-3 sm:flex-row'>
                <Button
                  asChild
                  size='lg'>
                  <Link href='#produtos'>
                    Ver produtos
                    <ArrowDown aria-hidden='true' />
                  </Link>
                </Button>
                {settings.whatsappPhone && (
                  <Button
                    asChild
                    size='lg'
                    variant='outline'>
                    <a
                      href={whatsappLink(settings.whatsappPhone)}
                      target='_blank'
                      rel='noopener noreferrer'>
                      <WhatsAppIcon className='text-whatsapp' />
                      Falar no WhatsApp
                    </a>
                  </Button>
                )}
              </div>
            </div>

            {heroImages.length >= 3 && (
              <div
                className='hidden grid-cols-2 gap-4 lg:grid'
                aria-hidden='true'>
                <ProductImage
                  src={heroImages[0].imageUrl}
                  alt=''
                  priority
                  sizes='280px'
                  className='row-span-2 h-full min-h-[320px] rounded-2xl border shadow-md'
                  imageClassName='p-4'
                />
                {heroImages.slice(1, 3).map((p) => (
                  <ProductImage
                    key={p.id}
                    src={p.imageUrl}
                    alt=''
                    sizes='280px'
                    className='aspect-[4/3] rounded-2xl border shadow-md'
                    imageClassName='p-3'
                  />
                ))}
              </div>
            )}
          </div>

          <ol className='mt-12 grid gap-3 sm:grid-cols-3 sm:gap-4'>
            {STEPS.map((step, index) => (
              <li
                key={step.title}
                className='flex gap-3 rounded-xl border bg-card/80 p-4 shadow-sm backdrop-blur'>
                <span className='flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent text-primary'>
                  <step.icon
                    className='h-5 w-5'
                    aria-hidden='true'
                  />
                </span>
                <div>
                  <p className='text-sm font-semibold'>
                    <span className='text-muted-foreground'>{index + 1}.</span> {step.title}
                  </p>
                  <p className='mt-0.5 text-sm text-muted-foreground'>{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section
        id='produtos'
        aria-labelledby='produtos-titulo'
        className='container mx-auto scroll-mt-20 px-4 py-10 sm:py-14'>
        <h2
          id='produtos-titulo'
          className='mb-6 text-2xl font-bold sm:text-3xl'>
          Produtos
        </h2>
        <CatalogBrowser products={products} />
      </section>
    </SiteShell>
  )
}
