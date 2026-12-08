'use client'

// Radio group rendered as clickable chips (product options: largura, gramatura, metragem).

import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'

interface OptionChipsProps {
  /** Used for the radio group name and ids */
  name: string
  legend: string
  options: string[]
  value: string
  onChange: (value: string) => void
}

/** Native radio inputs styled as selectable chips — keeps keyboard (arrow keys) and screen-reader support. */
export function OptionChips({ name, legend, options, value, onChange }: OptionChipsProps) {
  return (
    <fieldset className='space-y-2.5'>
      <legend className='mb-2.5 flex w-full items-baseline justify-between gap-2 text-sm font-semibold'>
        <span>{legend}</span>
        <span className='truncate text-sm font-normal text-muted-foreground'>{value}</span>
      </legend>
      <div className='flex flex-wrap gap-2'>
        {options.map((option, index) => {
          const id = `${name}-${index}`
          const checked = option === value
          return (
            <div key={id}>
              <input
                type='radio'
                id={id}
                name={name}
                value={option}
                checked={checked}
                onChange={() => onChange(option)}
                className='peer sr-only'
              />
              <label
                htmlFor={id}
                className={cn(
                  'inline-flex min-h-11 cursor-pointer select-none items-center gap-1.5 rounded-md border px-4 py-2 text-sm font-medium transition-colors',
                  'peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background',
                  checked
                    ? 'border-primary bg-primary text-primary-foreground shadow-sm'
                    : 'border-input bg-card text-foreground hover:border-primary/50 hover:bg-accent'
                )}>
                {checked && (
                  <Check
                    className='h-4 w-4'
                    aria-hidden='true'
                  />
                )}
                {option}
              </label>
            </div>
          )
        })}
      </div>
    </fieldset>
  )
}
