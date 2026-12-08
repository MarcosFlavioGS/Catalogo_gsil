'use client'

// Form for every field in SETTINGS_FIELDS (src/lib/site-settings.ts).

import { useEffect, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { SETTINGS_FIELDS, SiteSettings } from '@/lib/site-settings'
import { whatsappLink } from '@/lib/whatsapp'
import { updateSettings } from './actions'

const sections = [...new Set(SETTINGS_FIELDS.map((f) => f.section))]

export function SettingsForm({ settings }: { settings: SiteSettings }) {
  const router = useRouter()
  const [values, setValues] = useState<SiteSettings>(settings)
  const [isDirty, setIsDirty] = useState(false)
  const [status, setStatus] = useState<
    { type: 'success' } | { type: 'error'; message: string; unauthorized?: boolean } | null
  >(null)
  const [isSaving, startSaving] = useTransition()

  useEffect(() => {
    if (!isDirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [isDirty])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setValues((prev) => ({ ...prev, [name]: value }))
    setIsDirty(true)
    setStatus(null)
  }

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setStatus(null)
    startSaving(async () => {
      try {
        const result = await updateSettings(values)
        if (!result.ok) {
          setStatus({ type: 'error', message: result.error, unauthorized: result.unauthorized })
          return
        }
        setValues(result.settings)
        setIsDirty(false)
        setStatus({ type: 'success' })
        router.refresh()
      } catch (err) {
        console.error('Erro ao salvar textos:', err)
        setStatus({
          type: 'error',
          message: 'Não foi possível salvar agora. Verifique a internet e tente novamente.'
        })
      }
    })
  }

  const statusBox = status && (
    <div
      role={status.type === 'error' ? 'alert' : 'status'}
      className={
        status.type === 'error'
          ? 'rounded-md border border-destructive bg-destructive/10 p-4 text-sm text-destructive'
          : 'rounded-md border border-green-600 bg-green-50 p-4 text-green-800'
      }>
      {status.type === 'success' ? (
        'Textos salvos! O site já foi atualizado.'
      ) : (
        <>
          <p>{status.message}</p>
          {status.unauthorized && (
            <p className='mt-2'>
              <a
                href='/login'
                target='_blank'
                rel='noopener'
                className='font-semibold underline'>
                Entrar novamente (abre em outra aba)
              </a>{' '}
              e depois volte aqui e clique em salvar de novo.
            </p>
          )}
        </>
      )}
    </div>
  )

  return (
    <form
      onSubmit={handleSubmit}
      className='space-y-10 max-w-2xl'>
      {sections.map((section) => (
        <fieldset
          key={section}
          className='space-y-5'>
          <legend className='text-xl font-semibold mb-4'>{section}</legend>
          {SETTINGS_FIELDS.filter((f) => f.section === section).map((field) => (
            <div
              key={field.key}
              className='space-y-2'>
              <Label htmlFor={field.key}>{field.label}</Label>
              {field.multiline ? (
                <Textarea
                  id={field.key}
                  name={field.key}
                  value={values[field.key]}
                  onChange={handleChange}
                  rows={field.key === 'aboutText' ? 6 : 3}
                  required={field.required}
                />
              ) : (
                <Input
                  id={field.key}
                  name={field.key}
                  value={values[field.key]}
                  onChange={handleChange}
                  required={field.required}
                  inputMode={field.key === 'whatsappPhone' ? 'tel' : undefined}
                  type={field.key === 'email' ? 'email' : 'text'}
                />
              )}
              {field.help && <p className='text-sm text-muted-foreground'>{field.help}</p>}
              {field.key === 'whatsappPhone' && values.whatsappPhone && (
                <a
                  href={whatsappLink(values.whatsappPhone, 'Teste do site')}
                  target='_blank'
                  rel='noopener noreferrer'
                  className='text-sm underline text-primary'>
                  Testar este número no WhatsApp
                </a>
              )}
            </div>
          ))}
        </fieldset>
      ))}

      <div className='sticky bottom-0 -mx-4 space-y-3 border-t bg-white/95 px-4 py-4 backdrop-blur'>
        {statusBox}
        <Button
          type='submit'
          size='lg'
          className='w-full sm:w-auto'
          disabled={isSaving || !isDirty}>
          {isSaving ? 'Salvando...' : isDirty ? 'Salvar Textos' : 'Nenhuma alteração'}
        </Button>
      </div>
    </form>
  )
}
