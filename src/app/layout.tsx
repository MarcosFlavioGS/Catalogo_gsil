// Root layout: loads site settings once (metadata + SettingsProvider), mounts the cart hydrator and toasts.
import type { Metadata, Viewport } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import './globals.css'
import { Toaster } from 'sonner'
import { SettingsProvider } from '@/components/settings-provider'
import { CartHydrator } from '@/components/cart-hydrator'
import { getSettings } from '@/lib/settings'

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin']
})

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin']
})

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSettings()
  return {
    title: {
      default: `${settings.catalogTitle} | ${settings.companyName}`,
      template: `%s | ${settings.companyName}`
    },
    description: settings.catalogSubtitle,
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
}

export const viewport: Viewport = {
  themeColor: '#122023'
}

// Every page shows admin-editable texts, so render per request (data itself is cached).
export const dynamic = 'force-dynamic'

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSettings()

  return (
    <html lang='pt-BR'>
      <body className={`${geistSans.variable} ${geistMono.variable} font-sans`}>
        <SettingsProvider settings={settings}>{children}</SettingsProvider>
        <CartHydrator />
        <Toaster position='top-right' />
      </body>
    </html>
  )
}
