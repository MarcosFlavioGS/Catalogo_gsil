// Customer data checks used by the checkout form (instant feedback) and the server (authoritative).

import { OrderCustomer, documentKind } from '@/lib/order-types'

/** Returns an error message for the first problem found, or null when everything is fine. */
export function validateCustomer(c: OrderCustomer): string | null {
  if (!c.company?.trim()) return 'Informe a razão social ou seu nome completo.'
  if (!c.document?.trim()) return 'Informe o CNPJ ou CPF.'
  if (!documentKind(c.document)) return 'CNPJ ou CPF inválido. Confira os números.'
  if (!c.name?.trim()) return 'Informe o nome de quem vamos contatar.'
  const phoneDigits = (c.phone ?? '').replace(/\D/g, '')
  if (phoneDigits.length < 10 || phoneDigits.length > 13)
    return 'Informe um WhatsApp com DDD. Ex: (11) 91234-5678'
  if (c.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email)) return 'E-mail inválido.'
  if (c.delivery !== 'entrega' && c.delivery !== 'retirada') return 'Escolha Entrega ou Retirada.'
  if (c.delivery === 'entrega') {
    const a = c.address
    if (!a) return 'Informe o endereço de entrega.'
    if (a.cep.replace(/\D/g, '').length !== 8) return 'CEP inválido. Use 8 números, ex: 13010-000'
    if (!a.street.trim()) return 'Informe a rua do endereço de entrega.'
    if (!a.number.trim()) return 'Informe o número do endereço (ou "s/n").'
    if (!a.district.trim()) return 'Informe o bairro.'
    if (!a.city.trim()) return 'Informe a cidade.'
    if (!/^[A-Za-z]{2}$/.test(a.state.trim())) return 'Informe a UF com 2 letras, ex: SP'
  }
  return null
}
