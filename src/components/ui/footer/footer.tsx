'use client'

import Link from 'next/link'
import { useSettings } from '@/components/settings-provider'
import { FunctionComponent } from 'react'

const Footer: FunctionComponent = () => {
  const settings = useSettings()
  return (
    <footer
      id='footer'
      className='bg-gray-800 text-white py-6'>
      <div className='container mx-auto text-center'>
        <p className='text-sm sm:text-base'>
          &copy; {new Date().getFullYear()} {settings.companyName}. Todos os direitos reservados.
        </p>
        <Link
          href='/admin'
          className='mt-2 inline-block text-xs text-gray-400 hover:text-white'>
          Área administrativa
        </Link>
      </div>
    </footer>
  )
}

export default Footer
