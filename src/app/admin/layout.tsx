// Admin shell: re-checks the session (middleware is the first guard) and renders the admin top bar.
import Link from 'next/link'
import { Header } from '@/components/ui/header/header'
import Footer from '@/components/ui/footer/footer'
import { Button } from '@/components/ui/button'
import { redirect } from 'next/navigation'
import { logout } from '@/app/login/actions'
import { isAdmin } from '@/lib/session'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // Second line of defence behind the middleware
  if (!(await isAdmin())) redirect('/login')

  return (
    <div className='bg-white min-h-screen flex flex-col'>
      <Header />

      <div className='border-b bg-muted/40'>
        <div className='container mx-auto px-4 py-3 flex flex-wrap items-center gap-2'>
          <span className='font-semibold w-full sm:w-auto sm:mr-auto'>Painel administrativo</span>
          <Button
            asChild
            size='default'>
            <Link href='/admin/products/new'>Novo produto</Link>
          </Button>
          <Button
            asChild
            size='default'
            variant='outline'>
            <Link href='/admin'>Produtos</Link>
          </Button>
          <Button
            asChild
            size='default'
            variant='outline'>
            <Link href='/admin/orders'>Pedidos</Link>
          </Button>
          <Button
            asChild
            size='default'
            variant='outline'>
            <Link href='/admin/settings'>Textos do site</Link>
          </Button>
          <Button
            asChild
            size='default'
            variant='outline'>
            <Link href='/'>Ver site</Link>
          </Button>
          <form action={logout}>
            <Button
              type='submit'
              size='default'
              variant='ghost'>
              Sair
            </Button>
          </form>
        </div>
      </div>

      <main className='flex-1'>{children}</main>

      <Footer />
    </div>
  )
}
