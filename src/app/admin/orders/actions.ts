'use server'

// Server actions for orders: change status, save the internal note, delete. Admin only.

import { isAdmin } from '@/lib/session'
import { ORDER_STATUSES, OrderStatus, deleteOrderRow, updateOrderRow } from '@/lib/orders'
import type { ActionResult } from '../actions'

const UNAUTHORIZED: ActionResult = {
  ok: false,
  unauthorized: true,
  error: 'Sua sessão expirou. Entre novamente.'
}

export async function updateOrder(id: number, status: OrderStatus, adminNote: string): Promise<ActionResult> {
  if (!(await isAdmin())) return UNAUTHORIZED
  if (!ORDER_STATUSES.includes(status)) return { ok: false, error: 'Situação inválida.' }
  try {
    const found = await updateOrderRow(Number(id), status, String(adminNote ?? '').slice(0, 2000))
    return found ? { ok: true } : { ok: false, error: 'Pedido não encontrado.' }
  } catch (error) {
    console.error('Erro ao atualizar pedido:', error)
    return { ok: false, error: 'Não foi possível salvar agora. Tente novamente.' }
  }
}

export async function deleteOrder(id: number): Promise<ActionResult> {
  if (!(await isAdmin())) return UNAUTHORIZED
  try {
    const found = await deleteOrderRow(Number(id))
    return found ? { ok: true } : { ok: false, error: 'Pedido não encontrado.' }
  } catch (error) {
    console.error('Erro ao excluir pedido:', error)
    return { ok: false, error: 'Não foi possível excluir agora. Tente novamente.' }
  }
}
