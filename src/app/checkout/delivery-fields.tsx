'use client'

// Entrega/Retirada choice and the address fields, with CEP autofill from ViaCEP (browser-side).

import { useRef, useState } from 'react'
import { Truck, Store } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'
import type { DeliveryMethod, OrderAddress } from '@/lib/order-types'

export const EMPTY_ADDRESS: OrderAddress = {
  cep: '',
  street: '',
  number: '',
  complement: '',
  district: '',
  city: '',
  state: ''
}

function formatCep(value: string): string {
  const d = value.replace(/\D/g, '').slice(0, 8)
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d
}

/**
 * "Entrega ou Retirada" choice plus the delivery address. Typing a full CEP fills street,
 * bairro, cidade and UF using ViaCEP (free public API, called from the customer's browser).
 */
export function DeliveryFields({
  delivery,
  onDeliveryChange,
  address,
  onAddressChange,
  deliveryNote,
  pickupAddress
}: {
  delivery: DeliveryMethod | ''
  onDeliveryChange: (value: DeliveryMethod) => void
  address: OrderAddress
  onAddressChange: (address: OrderAddress) => void
  deliveryNote: string
  pickupAddress: string
}) {
  const [cepStatus, setCepStatus] = useState<'idle' | 'loading' | 'found' | 'notfound'>('idle')
  const numberRef = useRef<HTMLInputElement>(null)
  const lookup = useRef<AbortController | null>(null)

  const set = (field: keyof OrderAddress, value: string) => onAddressChange({ ...address, [field]: value })

  const handleCep = async (raw: string) => {
    const cep = formatCep(raw)
    const next = { ...address, cep }
    onAddressChange(next)
    const digits = cep.replace(/\D/g, '')
    if (digits.length !== 8) {
      setCepStatus('idle')
      return
    }
    lookup.current?.abort()
    const controller = new AbortController()
    lookup.current = controller
    setCepStatus('loading')
    try {
      const res = await fetch(`https://viacep.com.br/ws/${digits}/json/`, { signal: controller.signal })
      const data = (await res.json()) as {
        erro?: boolean
        logradouro?: string
        bairro?: string
        localidade?: string
        uf?: string
      }
      if (data.erro) {
        setCepStatus('notfound')
        return
      }
      onAddressChange({
        ...next,
        street: data.logradouro || next.street,
        district: data.bairro || next.district,
        city: data.localidade || next.city,
        state: data.uf || next.state
      })
      setCepStatus('found')
      numberRef.current?.focus()
    } catch (error) {
      if ((error as Error).name !== 'AbortError') setCepStatus('notfound')
    }
  }

  const choices = [
    { value: 'entrega' as const, title: 'Entrega', help: 'Enviamos para o seu endereço', Icon: Truck },
    {
      value: 'retirada' as const,
      title: 'Retirar no local',
      help: pickupAddress ? pickupAddress.split('\n')[0] : 'Você busca o pedido conosco',
      Icon: Store
    }
  ]

  return (
    <div className='space-y-5'>
      <fieldset className='space-y-3'>
        <legend className='text-sm font-medium'>
          Forma de entrega <span className='text-destructive'>*</span>
        </legend>
        <div className='grid gap-3 sm:grid-cols-2'>
          {choices.map(({ value, title, help, Icon }) => (
            <label
              key={value}
              className={cn(
                'flex cursor-pointer items-start gap-3 rounded-lg border p-4 transition',
                delivery === value
                  ? 'border-primary bg-primary/5 ring-1 ring-primary'
                  : 'hover:border-primary/40'
              )}>
              <input
                type='radio'
                name='delivery'
                value={value}
                checked={delivery === value}
                onChange={() => onDeliveryChange(value)}
                className='mt-1'
                required
              />
              <Icon
                className='mt-0.5 h-5 w-5 shrink-0 text-primary'
                aria-hidden='true'
              />
              <span>
                <span className='block font-medium'>{title}</span>
                <span className='block text-sm text-muted-foreground'>{help}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {delivery === 'retirada' && pickupAddress && (
        <p className='whitespace-pre-line rounded-lg bg-secondary p-4 text-sm'>
          <strong>Endereço para retirada:</strong>
          {'\n'}
          {pickupAddress}
        </p>
      )}

      {delivery === 'entrega' && (
        <div className='space-y-4 rounded-lg border p-4'>
          <p className='rounded-md bg-amber-50 p-3 text-sm text-amber-900'>{deliveryNote}</p>
          <div className='grid gap-4 sm:grid-cols-6'>
            <div className='space-y-2 sm:col-span-2'>
              <Label htmlFor='cep'>
                CEP <span className='text-destructive'>*</span>
              </Label>
              <Input
                id='cep'
                inputMode='numeric'
                autoComplete='postal-code'
                placeholder='00000-000'
                value={address.cep}
                onChange={(e) => handleCep(e.target.value)}
                required
              />
              <p
                className='text-xs text-muted-foreground'
                aria-live='polite'>
                {cepStatus === 'loading'
                  ? 'Buscando endereço…'
                  : cepStatus === 'notfound'
                    ? 'CEP não encontrado. Preencha o endereço abaixo.'
                    : cepStatus === 'found'
                      ? 'Endereço encontrado. Confira e informe o número.'
                      : 'Digite o CEP para preencher o endereço.'}
              </p>
            </div>
            <div className='space-y-2 sm:col-span-4'>
              <Label htmlFor='street'>
                Rua <span className='text-destructive'>*</span>
              </Label>
              <Input
                id='street'
                autoComplete='address-line1'
                value={address.street}
                onChange={(e) => set('street', e.target.value)}
                required
              />
            </div>
            <div className='space-y-2 sm:col-span-2'>
              <Label htmlFor='number'>
                Número <span className='text-destructive'>*</span>
              </Label>
              <Input
                id='number'
                ref={numberRef}
                value={address.number}
                onChange={(e) => set('number', e.target.value)}
                placeholder='Ex: 123 ou s/n'
                required
              />
            </div>
            <div className='space-y-2 sm:col-span-4'>
              <Label htmlFor='complement'>
                Complemento <span className='font-normal text-muted-foreground'>(opcional)</span>
              </Label>
              <Input
                id='complement'
                autoComplete='address-line2'
                value={address.complement}
                onChange={(e) => set('complement', e.target.value)}
                placeholder='Ex: Galpão 2, Sala 4'
              />
            </div>
            <div className='space-y-2 sm:col-span-2'>
              <Label htmlFor='district'>
                Bairro <span className='text-destructive'>*</span>
              </Label>
              <Input
                id='district'
                value={address.district}
                onChange={(e) => set('district', e.target.value)}
                required
              />
            </div>
            <div className='space-y-2 sm:col-span-3'>
              <Label htmlFor='city'>
                Cidade <span className='text-destructive'>*</span>
              </Label>
              <Input
                id='city'
                autoComplete='address-level2'
                value={address.city}
                onChange={(e) => set('city', e.target.value)}
                required
              />
            </div>
            <div className='space-y-2 sm:col-span-1'>
              <Label htmlFor='state'>
                UF <span className='text-destructive'>*</span>
              </Label>
              <Input
                id='state'
                autoComplete='address-level1'
                maxLength={2}
                value={address.state}
                onChange={(e) => set('state', e.target.value.toUpperCase())}
                placeholder='SP'
                required
              />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
