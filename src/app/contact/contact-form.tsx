'use client'

// Contact form: nothing is stored, it just opens WhatsApp with the typed message.

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { WhatsAppIcon } from '@/components/whatsapp'
import { useSettings } from '@/components/settings-provider'
import { whatsappLink } from '@/lib/whatsapp'

export function ContactForm() {
  const settings = useSettings()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const lines = [`Nome: ${name.trim()}`]
    if (email.trim()) lines.push(`E-mail: ${email.trim()}`)
    lines.push('', message.trim())
    const url = whatsappLink(settings.whatsappPhone, lines.join('\n'))
    const win = window.open(url, '_blank')
    if (!win) window.location.href = url
  }

  return (
    <form
      onSubmit={handleSubmit}
      className='space-y-5 rounded-xl border bg-card p-5 shadow-sm sm:p-6'>
      <h2 className='text-lg font-semibold'>Envie uma mensagem</h2>
      <div className='grid gap-5 sm:grid-cols-2'>
        <div className='space-y-2'>
          <Label htmlFor='name'>
            Nome <span className='text-destructive'>*</span>
          </Label>
          <Input
            id='name'
            type='text'
            autoComplete='name'
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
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
          />
        </div>
      </div>
      <div className='space-y-2'>
        <Label htmlFor='message'>
          Mensagem <span className='text-destructive'>*</span>
        </Label>
        <Textarea
          id='message'
          rows={5}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder='Conte o que você precisa: produto, medidas, quantidade…'
          required
        />
      </div>
      <Button
        type='submit'
        size='lg'
        variant='whatsapp'
        className='w-full sm:w-auto'>
        <WhatsAppIcon />
        Enviar pelo WhatsApp
      </Button>
    </form>
  )
}
