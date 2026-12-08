'use client'

// Rehydrates the persisted cart after mount (the store uses skipHydration).

import { useEffect } from 'react'
import useCartStore from '@/app/store'

/** Restores the saved cart from localStorage once the page is interactive. */
export function CartHydrator() {
  useEffect(() => {
    void useCartStore.persist.rehydrate()
  }, [])
  return null
}
