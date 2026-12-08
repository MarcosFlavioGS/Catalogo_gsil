'use client'

// Delete button on the admin product list, with a confirmation step.

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { deleteProduct } from './actions'

export function DeleteProductButton({ id, name }: { id: string; name: string }) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  const handleDelete = () => {
    if (!confirm(`Tem certeza que deseja excluir "${name}"?`)) return

    startTransition(async () => {
      try {
        const result = await deleteProduct(id)
        if (!result.ok) {
          toast.error(result.error, { duration: 10000 })
          if (result.unauthorized) router.push('/login?from=/admin')
          return
        }
        toast.success('Produto excluído com sucesso!')
        router.refresh()
      } catch (error) {
        console.error('Erro ao excluir produto:', error)
        toast.error('Não foi possível excluir agora. Verifique a internet e tente novamente.', {
          duration: 10000
        })
      }
    })
  }

  return (
    <Button
      variant='destructive'
      size='default'
      onClick={handleDelete}
      disabled={isPending}>
      {isPending ? 'Excluindo...' : 'Excluir'}
    </Button>
  )
}
