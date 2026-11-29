import type { Metadata } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import './globals.css'
import { Toaster } from 'sonner'
import { SettingsProvider } from '@/components/settings-provider'
import { getSettings } from '@/lib/settings'

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin']
})

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin']
})

export const metadata: Metadata = {
  title: 'Catalogo',
  description: 'Catalogo de produtos GSil Papeis',
  icons: {
    icon: '/logo.svg',
    shortcut: '/logo.svg',
    apple: '/logo.svg',
    other: {
      rel: 'apple-touch-icon-precomposed',
      url: '/logo.svg'
    }
  }
}

// Every page shows admin-editable texts, so render per request (data itself is cached).
export const dynamic = 'force-dynamic'

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSettings()

  return (
    <html lang='pt-BR'>
      <body className={`${geistSans.variable} ${geistMono.variable} font-sans`}>
        <SettingsProvider settings={settings}>{children}</SettingsProvider>
        <Toaster position='top-right' />
      </body>
    </html>
  )
}
