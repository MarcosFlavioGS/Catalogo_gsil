'use client'

// Password form with show/hide toggle.

import { useActionState, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { login } from './actions'

export function LoginForm({ from }: { from: string }) {
  const [error, formAction, isPending] = useActionState(login, null)
  const [showPassword, setShowPassword] = useState(false)

  return (
    <Card className='w-full max-w-sm h-fit'>
      <CardContent className='p-6'>
        <h1 className='text-2xl font-bold mb-6'>Área administrativa</h1>
        <form
          action={formAction}
          className='space-y-4'>
          <input
            type='hidden'
            name='from'
            value={from}
          />
          <div className='space-y-2'>
            <Label htmlFor='password'>Senha</Label>
            <Input
              id='password'
              name='password'
              type={showPassword ? 'text' : 'password'}
              autoComplete='current-password'
              autoFocus
              required
            />
            <label className='flex items-center gap-2 text-sm text-muted-foreground'>
              <input
                type='checkbox'
                checked={showPassword}
                onChange={(e) => setShowPassword(e.target.checked)}
              />
              Mostrar senha
            </label>
          </div>
          {error && <p className='text-sm text-destructive'>{error}</p>}
          <Button
            type='submit'
            size='lg'
            className='w-full'
            disabled={isPending}>
            {isPending ? 'Entrando...' : 'Entrar'}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
