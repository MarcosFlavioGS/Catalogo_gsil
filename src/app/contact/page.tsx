'use client'

import { Header } from '@/components/ui/header/header'
import Footer from '@/components/ui/footer/footer'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useState } from 'react'

import { useSettings } from '@/components/settings-provider'
import { whatsappLink } from '@/lib/whatsapp'

export default function ContactPage() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const settings = useSettings()

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    const text = `Nome: ${name}\nE-mail: ${email}\n\n${message}`
    window.open(whatsappLink(settings.whatsappPhone, text), '_blank')
  }

  return (
    <div>
      <Header />

      <div className='container mx-auto px-4 py-8'>
        <h1 className='text-3xl font-bold mb-2'>Contato</h1>
        <p className='text-muted-foreground mb-6'>{settings.contactIntro}</p>
        <form
          onSubmit={handleSubmit}
          className='space-y-4'>
          <div>
            <Label htmlFor='name'>Nome</Label>
            <Input
              id='name'
              type='text'
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div>
            <Label htmlFor='email'>E-mail</Label>
            <Input
              id='email'
              type='email'
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div>
            <Label htmlFor='message'>Mensagem</Label>
            <Textarea
              id='message'
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              required
            />
          </div>
          <Button type='submit'>Enviar pelo WhatsApp</Button>
        </form>
      </div>

      <Footer />
    </div>
  )
}
