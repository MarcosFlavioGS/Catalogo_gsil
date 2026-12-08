'use client'

// Accessible − / + quantity input.

import { Minus, Plus } from 'lucide-react'
import { cn } from '@/lib/utils'

interface QuantityStepperProps {
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
  label?: string
  size?: 'sm' | 'default'
  className?: string
}

export function QuantityStepper({
  value,
  onChange,
  min = 1,
  max = 9999,
  label = 'Quantidade',
  size = 'default',
  className
}: QuantityStepperProps) {
  const clamp = (n: number) => Math.min(max, Math.max(min, n))
  const box = size === 'sm' ? 'h-9 w-9' : 'h-11 w-11'

  return (
    <div
      role='group'
      aria-label={label}
      className={cn('inline-flex items-center rounded-md border border-input bg-card shadow-sm', className)}>
      <button
        type='button'
        onClick={() => onChange(clamp(value - 1))}
        disabled={value <= min}
        aria-label='Diminuir quantidade'
        className={cn(
          box,
          'inline-flex items-center justify-center rounded-l-md text-foreground transition-colors hover:bg-accent disabled:opacity-40 disabled:hover:bg-transparent'
        )}>
        <Minus className='h-4 w-4' />
      </button>
      <input
        type='number'
        inputMode='numeric'
        min={min}
        max={max}
        value={value}
        aria-label={label}
        onChange={(e) => {
          const n = parseInt(e.target.value, 10)
          if (!Number.isNaN(n)) onChange(clamp(n))
        }}
        className={cn(
          size === 'sm' ? 'h-9 w-12 text-sm' : 'h-11 w-14 text-base',
          'border-x border-input bg-transparent text-center font-semibold tabular-nums [appearance:textfield] focus-visible:relative focus-visible:z-10 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none'
        )}
      />
      <button
        type='button'
        onClick={() => onChange(clamp(value + 1))}
        disabled={value >= max}
        aria-label='Aumentar quantidade'
        className={cn(
          box,
          'inline-flex items-center justify-center rounded-r-md text-foreground transition-colors hover:bg-accent disabled:opacity-40'
        )}>
        <Plus className='h-4 w-4' />
      </button>
    </div>
  )
}
