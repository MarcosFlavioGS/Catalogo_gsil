'use client'

import Link from 'next/link'
import { company } from '@/data/company'
import { FunctionComponent } from 'react'

const Footer: FunctionComponent = () => {
  return (
    <footer
      id='footer'
      className='bg-gray-800 text-white py-6'>
      <div className='container mx-auto text-center'>
        <p className='text-sm sm:text-base'>
          &copy; {new Date().getFullYear()} {company.name}. All rights reserved.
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
