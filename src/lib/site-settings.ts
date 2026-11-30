// Editable site texts (managed in /admin/settings). Safe to import from client and server code.

export interface SiteSettings {
  companyName: string
  /** Digits only, with country + area code, e.g. 5511999998888 */
  whatsappPhone: string
  storeUrl: string
  email: string
  address: string
  catalogTitle: string
  catalogSubtitle: string
  aboutIntro: string
  aboutText: string
  aboutCta: string
  contactIntro: string
  orderGreeting: string
  orderClosing: string
  deliveryNote: string
}

export const DEFAULT_SETTINGS: SiteSettings = {
  companyName: 'GSil Papéis',
  whatsappPhone: '551124513366',
  storeUrl: 'https://www.gsilpapeis.com',
  email: '',
  address: '',
  catalogTitle: 'Catálogo de Produtos',
  catalogSubtitle: 'Papéis de alta qualidade para todas as necessidades',
  aboutIntro: 'Conheça mais sobre nossa história e nosso trabalho.',
  aboutText:
    'Somos uma empresa especializada em papéis em bobina para indústria e comércio, com atendimento próximo e entrega rápida.',
  aboutCta: 'Fale com a gente pelo WhatsApp e receba um orçamento sem compromisso.',
  contactIntro: 'Envie sua mensagem e responderemos pelo WhatsApp o mais rápido possível.',
  orderGreeting: 'Olá! Gostaria de fazer um pedido:',
  orderClosing: 'Agradeço a atenção!',
  deliveryNote: 'Entrega sujeita a custo, a ser informado após a confirmação de recebimento do pedido.'
}

export const SETTINGS_FIELDS: {
  key: keyof SiteSettings
  label: string
  help?: string
  multiline?: boolean
  required?: boolean
  section: string
}[] = [
  { section: 'Empresa', key: 'companyName', label: 'Nome da empresa', required: true },
  {
    section: 'Empresa',
    key: 'whatsappPhone',
    label: 'WhatsApp',
    help: 'Com 55 e DDD, só números. Ex: 5511912345678',
    required: true
  },
  {
    section: 'Empresa',
    key: 'storeUrl',
    label: 'Link da loja virtual',
    help: 'Deixe em branco para esconder o botão'
  },
  { section: 'Empresa', key: 'email', label: 'E-mail de contato', help: 'Opcional' },
  { section: 'Empresa', key: 'address', label: 'Endereço', help: 'Opcional', multiline: true },
  { section: 'Catálogo', key: 'catalogTitle', label: 'Título do catálogo', required: true },
  { section: 'Catálogo', key: 'catalogSubtitle', label: 'Subtítulo do catálogo' },
  { section: 'Página "Sobre"', key: 'aboutIntro', label: 'Frase de abertura' },
  { section: 'Página "Sobre"', key: 'aboutText', label: 'Texto sobre a empresa', multiline: true },
  {
    section: 'Página "Sobre"',
    key: 'aboutCta',
    label: 'Convite para contato (fim da página)',
    multiline: true
  },
  { section: 'Contato', key: 'contactIntro', label: 'Texto da página de contato', multiline: true },
  {
    section: 'Mensagem de pedido (WhatsApp)',
    key: 'orderGreeting',
    label: 'Início da mensagem',
    help: 'Aparece antes da lista de produtos'
  },
  { section: 'Mensagem de pedido (WhatsApp)', key: 'orderClosing', label: 'Fim da mensagem' },
  {
    section: 'Mensagem de pedido (WhatsApp)',
    key: 'deliveryNote',
    label: 'Aviso sobre o frete',
    help: 'Aparece quando o cliente escolhe Entrega',
    multiline: true
  }
]

export function normalizePhone(value: string): string {
  return String(value ?? '').replace(/\D/g, '')
}
