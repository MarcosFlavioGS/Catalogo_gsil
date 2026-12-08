// Admin login page (/login?from=/admin/...).
import { Header } from '@/components/ui/header/header'
import Footer from '@/components/ui/footer/footer'
import { LoginForm } from './login-form'

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ from?: string }> }) {
  const { from } = await searchParams

  return (
    <div className='bg-white min-h-screen flex flex-col'>
      <Header />
      <div className='container mx-auto px-4 py-16 flex-1 flex justify-center'>
        <LoginForm from={from ?? '/admin'} />
      </div>
      <Footer />
    </div>
  )
}
