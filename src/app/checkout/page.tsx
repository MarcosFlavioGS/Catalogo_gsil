'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'
import { ArrowLeft, CheckCircle2, ShoppingCart } from 'lucide-react'
import useCartStore, { useCartHydrated, cartLineKey } from '@/app/store'
import { SiteShell } from '@/components/site-shell'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { WhatsAppIcon } from '@/components/whatsapp'
import { useSettings } from '@/components/settings-provider'
import { buildOrderMessage, cartTotal, whatsappLink } from '@/lib/whatsapp'
import { formatPrice } from '@/lib/format'
import { placeOrder } from './actions'

const NEXT_STEPS = [
  'Ao enviar, o WhatsApp abre com a mensagem do pedido já preenchida.',
  'Confira a mensagem e toque em enviar.',
  'Nossa equipe responde para confirmar valores, disponibilidade e entrega.'
]

const SAVE_TIMEOUT_MS = 6000

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | null> {
  return Promise.race([promise, new Promise<null>((resolve) => setTimeout(() => resolve(null), ms))])
}

export default function CheckoutPage() {
  const { items, clear } = useCartStore()
  const hydrated = useCartHydrated()
  const settings = useSettings()
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    company: '',
    document: '',
    city: '',
    notes: '',
    website: '' // honeypot, hidden from people
  })
  const [isSending, setIsSending] = useState(false)
  const [sent, setSent] = useState<{ orderId: number | null; url: string } | null>(null)

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isSending) return
    setIsSending(true)

    // Open the tab now, while we still have the click: browsers block pop-ups opened after an await
    const win = window.open('', '_blank')

    const customer = {
      name: form.name.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      company: form.company.trim(),
      document: form.document.trim(),
      city: form.city.trim(),
      notes: form.notes.trim()
    }

    // Save the order so it shows up in the admin even if the WhatsApp message is never sent.
    // If saving fails or is slow, still send the customer to WhatsApp — never lose the sale.
    let orderId: number | null = null
    try {
      const result = await withTimeout(
        placeOrder(
          { ...customer, website: form.website },
          items.map((i) => ({
            id: i.id,
            quantity: i.quantity,
            size: i.size,
            weight: i.weight,
            length: i.length
          }))
        ),
        SAVE_TIMEOUT_MS
      )
      if (result?.ok && result.orderId) orderId = result.orderId
    } catch (error) {
      console.error('Falha ao registrar pedido:', error)
    }

    const url = whatsappLink(
      settings.whatsappPhone,
      buildOrderMessage(items, customer, settings, orderId ?? undefined)
    )
    if (win) win.location.href = url
    else window.location.href = url

    setSent({ orderId, url })
    clear()
    setIsSending(false)
  }

  if (sent) {
    return (
      <SiteShell whatsappFab={false}>
        <div className='container mx-auto px-4 py-16 sm:py-24'>
          <div className='mx-auto flex max-w-md flex-col items-center text-center'>
            <span className='flex h-16 w-16 items-center justify-center rounded-full bg-accent text-primary'>
              <CheckCircle2
                className='h-8 w-8'
                aria-hidden='true'
              />
            </span>
            <h1 className='mt-6 text-2xl font-bold sm:text-3xl'>
              {sent.orderId ? `Pedido #${sent.orderId} registrado!` : 'Pedido pronto!'}
            </h1>
            <p className='mt-2 text-muted-foreground'>
              Agora é só enviar a mensagem no WhatsApp. Se ele não abriu sozinho, toque no botão abaixo.
            </p>
            <Button
              asChild
              size='lg'
              variant='whatsapp'
              className='mt-8 w-full'>
              <a
                href={sent.url}
                target='_blank'
                rel='noopener noreferrer'>
                <WhatsAppIcon />
                Abrir o WhatsApp
              </a>
            </Button>
            <Button
              asChild
              variant='ghost'
              className='mt-3'>
              <Link href='/'>Voltar ao catálogo</Link>
            </Button>
          </div>
        </div>
      </SiteShell>
    )
  }

  if (!hydrated) {
    return (
      <SiteShell>
        <div
          className='container mx-auto px-4 py-24 text-center text-muted-foreground'
          aria-busy='true'>
          Carregando…
        </div>
      </SiteShell>
    )
  }

  if (items.length === 0) {
    return (
      <SiteShell>
        <div className='container mx-auto px-4 py-16 sm:py-24'>
          <div className='mx-auto flex max-w-md flex-col items-center text-center'>
            <span className='flex h-16 w-16 items-center justify-center rounded-full bg-accent text-primary'>
              <ShoppingCart
                className='h-7 w-7'
                aria-hidden='true'
              />
            </span>
            <h1 className='mt-6 text-2xl font-bold sm:text-3xl'>Nenhum item para finalizar</h1>
            <p className='mt-2 text-muted-foreground'>
              Adicione produtos ao carrinho antes de enviar seu pedido.
            </p>
            <Button
              asChild
              size='lg'
              className='mt-8'>
              <Link href='/'>Ver catálogo</Link>
            </Button>
          </div>
        </div>
      </SiteShell>
    )
  }

  return (
    <SiteShell whatsappFab={false}>
      <div className='container mx-auto px-4 py-8 sm:py-12'>
        <Link
          href='/cart'
          className='mb-4 inline-flex items-center gap-1.5 rounded-md text-sm font-medium text-primary hover:underline'>
          <ArrowLeft
            className='h-4 w-4'
            aria-hidden='true'
          />
          Voltar ao carrinho
        </Link>
        <h1 className='text-3xl font-bold sm:text-4xl'>Finalizar pedido</h1>
        <p className='mt-1 text-muted-foreground'>
          Informe seus dados e enviaremos o pedido para a {settings.companyName} pelo WhatsApp.
        </p>

        <div className='mt-8 grid gap-8 lg:grid-cols-[1fr_400px]'>
          <form
            onSubmit={handleSubmit}
            className='space-y-6 rounded-xl border bg-card p-5 shadow-sm sm:p-6'>
            <h2 className='text-lg font-semibold'>Seus dados</h2>
            <div className='grid gap-6 sm:grid-cols-2'>
              <div className='space-y-2'>
                <Label htmlFor='name'>
                  Seu nome <span className='text-destructive'>*</span>
                </Label>
                <Input
                  id='name'
                  name='name'
                  value={form.name}
                  onChange={handleChange}
                  autoComplete='name'
                  placeholder='Como devemos chamar você?'
                  required
                />
              </div>
              <div className='space-y-2'>
                <Label htmlFor='phone'>
                  Seu WhatsApp <span className='text-destructive'>*</span>
                </Label>
                <Input
                  id='phone'
                  name='phone'
                  value={form.phone}
                  onChange={handleChange}
                  type='tel'
                  inputMode='tel'
                  autoComplete='tel'
                  placeholder='(11) 91234-5678'
                  required
                />
              </div>
              <div className='space-y-2'>
                <Label htmlFor='company'>
                  Empresa <span className='font-normal text-muted-foreground'>(opcional)</span>
                </Label>
                <Input
                  id='company'
                  name='company'
                  value={form.company}
                  onChange={handleChange}
                  autoComplete='organization'
                  placeholder='Nome da empresa'
                />
              </div>
              <div className='space-y-2'>
                <Label htmlFor='document'>
                  CNPJ ou CPF <span className='font-normal text-muted-foreground'>(opcional)</span>
                </Label>
                <Input
                  id='document'
                  name='document'
                  value={form.document}
                  onChange={handleChange}
                  inputMode='numeric'
                  placeholder='00.000.000/0000-00'
                />
              </div>
              <div className='space-y-2'>
                <Label htmlFor='email'>
                  E-mail <span className='font-normal text-muted-foreground'>(opcional)</span>
                </Label>
                <Input
                  id='email'
                  name='email'
                  value={form.email}
                  onChange={handleChange}
                  type='email'
                  autoComplete='email'
                  placeholder='voce@empresa.com.br'
                />
              </div>
              <div className='space-y-2'>
                <Label htmlFor='city'>
                  Cidade / UF <span className='font-normal text-muted-foreground'>(opcional)</span>
                </Label>
                <Input
                  id='city'
                  name='city'
                  value={form.city}
                  onChange={handleChange}
                  autoComplete='address-level2'
                  placeholder='Ex: São Paulo / SP'
                />
              </div>
            </div>
            <p className='-mt-3 text-xs text-muted-foreground'>
              Usamos seu WhatsApp apenas para responder sobre este pedido.
            </p>

            <div className='space-y-2'>
              <Label htmlFor='notes'>
                Observações <span className='font-normal text-muted-foreground'>(opcional)</span>
              </Label>
              <Textarea
                id='notes'
                name='notes'
                rows={3}
                value={form.notes}
                onChange={handleChange}
                placeholder='Prazo desejado, forma de entrega, dúvidas…'
              />
            </div>

            {/* Honeypot: hidden from people, bots tend to fill it */}
            <div
              aria-hidden='true'
              className='absolute -left-[9999px] h-0 w-0 overflow-hidden'>
              <label htmlFor='website'>Não preencha</label>
              <input
                id='website'
                name='website'
                tabIndex={-1}
                autoComplete='off'
                value={form.website}
                onChange={handleChange}
              />
            </div>

            <div className='rounded-lg bg-secondary p-4'>
              <h3 className='text-sm font-semibold'>O que acontece depois?</h3>
              <ol className='mt-2 space-y-1.5 text-sm text-muted-foreground'>
                {NEXT_STEPS.map((step, i) => (
                  <li
                    key={step}
                    className='flex gap-2'>
                    <span className='flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground'>
                      {i + 1}
                    </span>
                    {step}
                  </li>
                ))}
              </ol>
            </div>

            <Button
              type='submit'
              size='lg'
              variant='whatsapp'
              className='w-full'
              disabled={isSending}>
              <WhatsAppIcon />
              {isSending ? 'Registrando pedido…' : 'Enviar pedido pelo WhatsApp'}
            </Button>
          </form>

          <aside className='lg:sticky lg:top-24 lg:self-start'>
            <div className='rounded-xl border bg-card p-5 shadow-sm sm:p-6'>
              <h2 className='text-lg font-semibold'>Resumo do pedido</h2>
              <ul className='mt-4 divide-y'>
                {items.map((item) => (
                  <li
                    key={cartLineKey(item)}
                    className='flex gap-3 py-3 first:pt-0'>
                    <div className='relative h-14 w-14 shrink-0 overflow-hidden rounded-md border bg-white'>
                      <Image
                        src={item.imageUrl}
                        alt=''
                        fill
                        sizes='56px'
                        className='object-contain p-1'
                      />
                    </div>
                    <div className='min-w-0 flex-1'>
                      <p className='text-sm font-medium leading-snug'>{item.name}</p>
                      <p className='text-xs text-muted-foreground'>
                        {[item.size, item.weight, item.length].filter(Boolean).join(' · ')}
                      </p>
                      <p className='text-xs text-muted-foreground'>
                        {item.quantity} × {formatPrice(item.price)}
                      </p>
                    </div>
                    <p className='text-sm font-semibold tabular-nums'>
                      {formatPrice(item.price * item.quantity)}
                    </p>
                  </li>
                ))}
              </ul>
              <div className='mt-2 flex items-baseline justify-between border-t pt-4'>
                <span className='font-semibold'>Total estimado</span>
                <span className='text-2xl font-bold tabular-nums text-primary'>
                  {formatPrice(cartTotal(items))}
                </span>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </SiteShell>
  )
}
