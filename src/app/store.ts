// Cart store (Zustand), persisted in localStorage "gsil-cart". A line is unique per
// product id + size + weight + length (cartLineKey). Hydrated by <CartHydrator /> to avoid SSR mismatch.
import { ProductCart } from '@/types/product'
import { useEffect, useState } from 'react'
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

interface Cart {
  itemCount: number
  items: ProductCart[]
  addItem: (item: ProductCart) => void
  /** `key` is the cart line key, see `cartLineKey()` */
  removeItem: (key: string) => void
  /** `key` is the cart line key, see `cartLineKey()` */
  updateQuantity: (key: string, quantity: number) => void
  clear: () => void
}

/** The same product with different size/weight/length options is a separate cart line. */
export function cartLineKey(item: Pick<ProductCart, 'id' | 'size' | 'weight' | 'length'>): string {
  return [item.id, item.size ?? '', item.weight ?? '', item.length ?? ''].join('|')
}

function countItems(items: ProductCart[]): number {
  return items.reduce((total, item) => total + item.quantity, 0)
}

// The cart is kept in the visitor's browser (localStorage), so it survives reloads — no database involved.
// skipHydration avoids a server/client mismatch; <CartHydrator /> loads it after the first render.
const useCartStore = create<Cart>()(
  persist(
    (set) => ({
      itemCount: 0,
      items: [],
      addItem: (item: ProductCart) =>
        set((state) => {
          const key = cartLineKey(item)
          const exists = state.items.some((i) => cartLineKey(i) === key)

          const items = exists
            ? state.items.map((i) =>
                cartLineKey(i) === key ? { ...i, quantity: i.quantity + item.quantity } : i
              )
            : [...state.items, item]

          return { items, itemCount: countItems(items) }
        }),
      removeItem: (key: string) =>
        set((state) => {
          const items = state.items.filter((i) => cartLineKey(i) !== key)
          return { items, itemCount: countItems(items) }
        }),
      updateQuantity: (key: string, quantity: number) =>
        set((state) => {
          if (quantity < 1) return state
          const items = state.items.map((i) => (cartLineKey(i) === key ? { ...i, quantity } : i))
          return { items, itemCount: countItems(items) }
        }),
      clear: () => set({ items: [], itemCount: 0 })
    }),
    {
      name: 'gsil-cart',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ items: state.items, itemCount: state.itemCount }),
      skipHydration: true
    }
  )
)

export default useCartStore

/** False until the saved cart has been loaded from localStorage (avoids flashing "carrinho vazio"). */
export function useCartHydrated(): boolean {
  const [hydrated, setHydrated] = useState(false)
  useEffect(() => {
    if (useCartStore.persist.hasHydrated()) setHydrated(true)
    return useCartStore.persist.onFinishHydration(() => setHydrated(true))
  }, [])
  return hydrated
}
