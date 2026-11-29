'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'
import { toast } from 'sonner'
import { ArrowLeft, ShoppingCart } from 'lucide-react'
import useCartStore, { cartLineKey } from '@/app/store'
import { SiteShell } from '@/components/site-shell'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { WhatsAppIcon } from '@/components/whatsapp'
import { useSettings } from '@/components/settings-provider'
import { buildOrderMessage, cartTotal, whatsappLink } from '@/lib/whatsapp'
import { formatPrice } from '@/lib/format'

const NEXT_STEPS = [
  'Ao enviar, o WhatsApp abre com a mensagem do pedido já preenchida.',
  'Confira a mensagem e toque em enviar.',
  'Nossa equipe responde para confirmar valores, disponibilidade e entrega.'
]

export default function CheckoutPage() {
  const { items } = useCartStore()
  const settings = useSettings()
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [notes, setNotes] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const message = buildOrderMessage(
      items,
      { name: name.trim(), phone: phone.trim(), email: email.trim(), notes: notes.trim() },
      settings
    )
    const url = whatsappLink(settings.whatsappPhone, message)
    // No 'noopener' feature here: with it window.open always returns null and we couldn't detect a blocked pop-up
    const win = window.open(url, '_blank')
    // Pop-up blocked (common on mobile in-app browsers) → navigate in the same tab
    if (!win) window.location.href = url
    toast.success('Abrindo o WhatsApp com seu pedido…')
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
            <div className='space-y-2'>
              <Label htmlFor='name'>
                Nome ou empresa <span className='text-destructive'>*</span>
              </Label>
              <Input
                id='name'
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete='name'
                placeholder='Como devemos chamar você?'
                required
              />
            </div>

            <div className='grid gap-6 sm:grid-cols-2'>
              <div className='space-y-2'>
                <Label htmlFor='phone'>
                  Telefone <span className='font-normal text-muted-foreground'>(opcional)</span>
                </Label>
                <Input
                  id='phone'
                  type='tel'
                  inputMode='tel'
                  autoComplete='tel'
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder='(11) 91234-5678'
                />
              </div>
              <div className='space-y-2'>
                <Label htmlFor='email'>
                  E-mail <span className='font-normal text-muted-foreground'>(opcional)</span>
                </Label>
                <Input
                  id='email'
                  type='email'
                  autoComplete='email'
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder='voce@empresa.com.br'
                />
              </div>
            </div>

            <div className='space-y-2'>
              <Label htmlFor='notes'>
                Observações <span className='font-normal text-muted-foreground'>(opcional)</span>
              </Label>
              <Textarea
                id='notes'
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder='CNPJ, cidade para entrega, prazo desejado…'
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
              className='w-full'>
              <WhatsAppIcon />
              Enviar pedido pelo WhatsApp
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
