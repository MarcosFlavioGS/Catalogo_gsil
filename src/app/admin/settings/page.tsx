// Admin → Textos do site.
import { getSettings } from '@/lib/settings'
import { SettingsForm } from './settings-form'

export const dynamic = 'force-dynamic'

export default async function SettingsPage() {
  const settings = await getSettings()

  return (
    <div className='container mx-auto px-4 py-8'>
      <h1 className='text-3xl font-bold mb-2'>Textos do site</h1>
      <p className='text-muted-foreground mb-8'>
        Altere os textos e contatos que aparecem no site. As mudanças aparecem assim que você salvar.
      </p>
      <SettingsForm settings={settings} />
    </div>
  )
}
