'use client'

import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { formatPrice, parsePrice, splitOptions } from '@/lib/format'
import { MAX_TIERS, PriceTier, formatKg, rollWeightKg } from '@/lib/pricing'
import type { ProductFormValues } from '../actions'

type TierRow = ProductFormValues['priceTiers'][number]

const MAX_PREVIEW_ROWS = 40

/** Turns the editable rows into tiers, skipping incomplete ones (for the live preview only). */
function previewTiers(rows: TierRow[]): PriceTier[] {
  return rows
    .map((row, index) => ({
      name: row.name.trim() || `Tabela ${index + 1}`,
      pricePerKg: parsePrice(row.pricePerKg),
      minQuantity: index === 0 ? 1 : Math.floor(Number(row.minQuantity))
    }))
    .filter((t) => Number.isFinite(t.pricePerKg) && t.pricePerKg > 0 && t.minQuantity >= 1)
}

/**
 * Editor for price tables (Varejo, Atacado…). Each table has a price per kg and the quantity
 * from which it applies; a preview shows the resulting price of every size combination.
 */
export function PriceTiersField({
  rows,
  onChange,
  sizeOptions,
  weightOptions,
  lengthOptions
}: {
  rows: TierRow[]
  onChange: (rows: TierRow[]) => void
  sizeOptions: string
  weightOptions: string
  lengthOptions: string
}) {
  const update = (index: number, field: keyof TierRow, value: string) =>
    onChange(rows.map((row, i) => (i === index ? { ...row, [field]: value } : row)))

  const sizes = splitOptions(sizeOptions)
  const weights = splitOptions(weightOptions)
  const lengths = splitOptions(lengthOptions)
  const tiers = previewTiers(rows)

  const combos: { label: string; kg: number | null }[] = []
  for (const w of weights)
    for (const size of sizes)
      for (const length of lengths)
        combos.push({ label: `${size} × ${length} · ${w}`, kg: rollWeightKg({ size, weight: w, length }) })
  const unreadable = combos.filter((c) => c.kg === null)
  const missing = [
    !sizes.length && 'Tamanhos',
    !weights.length && 'Gramaturas',
    !lengths.length && 'Metragens'
  ].filter(Boolean)

  return (
    <div className='space-y-4'>
      <div className='rounded-md bg-muted/60 p-3 text-sm text-muted-foreground'>
        O preço de cada bobina é calculado pelo peso: <strong>largura × metragem × gramatura</strong>. Ex:
        70cm × 100m × 20g/m² = 1,4 kg. Com R$ 18,00/kg a bobina sai por R$ 25,20. A tabela muda sozinha
        conforme a quantidade que o cliente coloca no carrinho.
      </div>

      <ul className='space-y-3'>
        {rows.map((row, index) => (
          <li
            key={index}
            className='grid grid-cols-2 gap-3 rounded-lg border p-3 sm:grid-cols-[1fr_140px_140px_auto] sm:items-end'>
            <div className='col-span-2 space-y-1 sm:col-span-1'>
              <Label htmlFor={`tier-name-${index}`}>Nome da tabela</Label>
              <Input
                id={`tier-name-${index}`}
                value={row.name}
                onChange={(e) => update(index, 'name', e.target.value)}
                placeholder={index === 0 ? 'Ex: Varejo' : 'Ex: Atacado'}
              />
            </div>
            <div className='space-y-1'>
              <Label htmlFor={`tier-price-${index}`}>R$ por kg</Label>
              <Input
                id={`tier-price-${index}`}
                inputMode='decimal'
                value={row.pricePerKg}
                onChange={(e) => update(index, 'pricePerKg', e.target.value)}
                placeholder='Ex: 18,50'
              />
            </div>
            <div className='space-y-1'>
              <Label htmlFor={`tier-min-${index}`}>A partir de (un.)</Label>
              <Input
                id={`tier-min-${index}`}
                inputMode='numeric'
                value={index === 0 ? '1' : row.minQuantity}
                disabled={index === 0}
                onChange={(e) => update(index, 'minQuantity', e.target.value)}
                placeholder='Ex: 10'
              />
            </div>
            <Button
              type='button'
              variant='ghost'
              className='col-span-2 justify-self-end text-destructive hover:bg-destructive/10 hover:text-destructive sm:col-span-1'
              disabled={rows.length === 1}
              onClick={() => onChange(rows.filter((_, i) => i !== index))}>
              <Trash2 aria-hidden='true' />
              Remover
            </Button>
          </li>
        ))}
      </ul>

      <Button
        type='button'
        variant='outline'
        disabled={rows.length >= MAX_TIERS}
        onClick={() => onChange([...rows, { name: '', pricePerKg: '', minQuantity: '' }])}>
        <Plus aria-hidden='true' />
        Adicionar tabela de preço
      </Button>

      <div className='space-y-2'>
        <p className='text-sm font-semibold'>Prévia dos preços por bobina</p>
        {missing.length > 0 ? (
          <p className='text-sm text-muted-foreground'>
            Preencha {missing.join(', ')} acima para ver os preços calculados.
          </p>
        ) : (
          <>
            {unreadable.length > 0 && (
              <p
                role='alert'
                className='rounded-md border border-destructive bg-destructive/10 p-3 text-sm text-destructive'>
                Não consegui ler: {unreadable.map((c) => c.label).join('; ')}. Use valores como 70cm, 100m e
                20g/m².
              </p>
            )}
            <div className='overflow-x-auto rounded-lg border'>
              <table className='w-full text-sm'>
                <thead className='bg-muted/60 text-left'>
                  <tr>
                    <th className='p-2 font-medium'>Opção</th>
                    <th className='p-2 font-medium'>Peso</th>
                    {tiers.map((t) => (
                      <th
                        key={t.name + t.minQuantity}
                        className='p-2 font-medium'>
                        {t.name}
                        <span className='block text-xs font-normal text-muted-foreground'>
                          {t.minQuantity === 1 ? 'a partir de 1 un.' : `a partir de ${t.minQuantity} un.`}
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {combos.slice(0, MAX_PREVIEW_ROWS).map((c) => (
                    <tr
                      key={c.label}
                      className='border-t'>
                      <td className='p-2'>{c.label}</td>
                      <td className='p-2 tabular-nums'>{c.kg === null ? '—' : formatKg(c.kg)}</td>
                      {tiers.map((t) => (
                        <td
                          key={t.name + t.minQuantity}
                          className='p-2 tabular-nums'>
                          {c.kg === null ? '—' : formatPrice(Math.round(c.kg * t.pricePerKg * 100) / 100)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {combos.length > MAX_PREVIEW_ROWS && (
              <p className='text-xs text-muted-foreground'>
                Mostrando {MAX_PREVIEW_ROWS} de {combos.length} combinações.
              </p>
            )}
          </>
        )}
      </div>
    </div>
  )
}
