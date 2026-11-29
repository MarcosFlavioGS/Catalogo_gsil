import { ProductCart } from '@/types/product'
import { create } from 'zustand'

interface Cart {
  itemCount: number
  items: ProductCart[]
  addItem: (item: ProductCart) => void
  /** `key` is the cart line key, see `cartLineKey()` */
  removeItem: (key: string) => void
  /** `key` is the cart line key, see `cartLineKey()` */
  updateQuantity: (key: string, quantity: number) => void
}

/** The same product with different size/weight/length options is a separate cart line. */
export function cartLineKey(item: Pick<ProductCart, 'id' | 'size' | 'weight' | 'length'>): string {
  return [item.id, item.size ?? '', item.weight ?? '', item.length ?? ''].join('|')
}

function countItems(items: ProductCart[]): number {
  return items.reduce((total, item) => total + item.quantity, 0)
}

const useCartStore = create<Cart>((set) => ({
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
    })
}))

export default useCartStore
