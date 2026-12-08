'use client'

// Client-side search and category filter over the product list.

import { useMemo, useState } from 'react'
import { PackageSearch, Search, X } from 'lucide-react'
import { Product } from '@/types/product'
import { ProductCard } from '@/components/product-card'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const ALL = '__all__'

function normalize(value: string) {
  return value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}

export function CatalogBrowser({ products }: { products: Product[] }) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState(ALL)

  const categories = useMemo(() => {
    const counts = new Map<string, number>()
    products.forEach((p) => p.category && counts.set(p.category, (counts.get(p.category) ?? 0) + 1))
    return [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0], 'pt-BR'))
  }, [products])

  const filtered = useMemo(() => {
    const q = normalize(query.trim())
    return products.filter((p) => {
      if (category !== ALL && p.category !== category) return false
      if (!q) return true
      const haystack = normalize(
        [p.name, p.description, p.category, ...(p.sizeOptions ?? []), ...(p.weight ?? [])].join(' ')
      )
      return q.split(/\s+/).every((term) => haystack.includes(term))
    })
  }, [products, query, category])

  const clear = () => {
    setQuery('')
    setCategory(ALL)
  }

  const chip = (value: string, label: string, count: number) => {
    const active = category === value
    return (
      <button
        key={value}
        type='button'
        aria-pressed={active}
        onClick={() => setCategory(value)}
        className={cn(
          'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition-colors',
          active
            ? 'border-primary bg-primary text-primary-foreground'
            : 'border-input bg-card text-foreground hover:border-primary/40 hover:bg-accent'
        )}>
        {label}
        <span
          className={cn(
            'text-xs tabular-nums',
            active ? 'text-primary-foreground/75' : 'text-muted-foreground'
          )}>
          {count}
        </span>
      </button>
    )
  }

  return (
    <div>
      <div className='flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between'>
        <div
          role='group'
          aria-label='Filtrar por categoria'
          className='-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] lg:mx-0 lg:flex-wrap lg:px-0'>
          {chip(ALL, 'Todos', products.length)}
          {categories.map(([name, count]) => chip(name, name, count))}
        </div>

        <div className='relative w-full lg:w-80'>
          <label
            htmlFor='catalog-search'
            className='sr-only'>
            Buscar produtos
          </label>
          <Search
            className='pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground'
            aria-hidden='true'
          />
          <input
            id='catalog-search'
            type='search'
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder='Buscar por nome, gramatura…'
            className='flex h-11 w-full rounded-md border border-input bg-card pl-9 pr-9 text-base shadow-sm placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:text-sm [&::-webkit-search-cancel-button]:hidden'
          />
          {query && (
            <button
              type='button'
              onClick={() => setQuery('')}
              aria-label='Limpar busca'
              className='absolute right-1.5 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground'>
              <X className='h-4 w-4' />
            </button>
          )}
        </div>
      </div>

      <p
        className='mt-4 text-sm text-muted-foreground'
        aria-live='polite'>
        {filtered.length === 1 ? '1 produto' : `${filtered.length} produtos`}
        {category !== ALL && (
          <>
            {' '}
            em <span className='font-medium text-foreground'>{category}</span>
          </>
        )}
      </p>

      {filtered.length > 0 ? (
        <ul className='mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6'>
          {filtered.map((product, index) => (
            <li key={product.id}>
              <ProductCard
                product={product}
                priority={index < 3}
              />
            </li>
          ))}
        </ul>
      ) : (
        <div className='mt-6 flex flex-col items-center rounded-xl border border-dashed bg-card px-6 py-14 text-center'>
          <PackageSearch
            className='h-10 w-10 text-muted-foreground'
            aria-hidden='true'
          />
          <h3 className='mt-4 text-lg font-semibold'>Nenhum produto encontrado</h3>
          <p className='mt-1 max-w-sm text-sm text-muted-foreground'>
            {products.length === 0
              ? 'Ainda não há produtos cadastrados no catálogo.'
              : 'Tente buscar por outro termo ou escolha outra categoria.'}
          </p>
          {products.length > 0 && (
            <Button
              variant='outline'
              className='mt-5'
              onClick={clear}>
              Limpar filtros
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
