import { Header } from '@/components/ui/header/header'
import Footer from '@/components/ui/footer/footer'
import { WhatsAppFab } from '@/components/whatsapp'

/** Public page frame: sticky header, main landmark, footer and (optionally) the floating WhatsApp button. */
export function SiteShell({
  children,
  whatsappFab = true,
  fabRaised = false
}: {
  children: React.ReactNode
  whatsappFab?: boolean
  /** The page has a mobile sticky bottom bar: the floating button is shown on desktop only */
  fabRaised?: boolean
}) {
  return (
    <div className='flex min-h-screen flex-col'>
      <Header />
      <main
        id='conteudo'
        className='flex-1'>
        {children}
      </main>
      <Footer />
      {whatsappFab && <WhatsAppFab raised={fabRaised} />}
    </div>
  )
}
