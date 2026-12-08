// 404 page.
import Link from 'next/link'
import { SiteShell } from '@/components/site-shell'
import { Button } from '@/components/ui/button'

export default function NotFound() {
  return (
    <SiteShell>
      <div className='container mx-auto flex flex-col items-center px-4 py-20 text-center sm:py-28'>
        <p className='text-sm font-semibold text-primary'>Erro 404</p>
        <h1 className='mt-2 text-3xl font-bold sm:text-4xl'>Página não encontrada</h1>
        <p className='mt-3 max-w-md text-muted-foreground'>
          O endereço pode ter mudado ou o produto não está mais disponível.
        </p>
        <Button
          asChild
          size='lg'
          className='mt-8'>
          <Link href='/'>Voltar ao catálogo</Link>
        </Button>
      </div>
    </SiteShell>
  )
}
