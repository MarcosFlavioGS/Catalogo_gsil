'use client'

// Price section for "by weight" products: price tables (Varejo/Atacado…), tubete kg per width,
// discount % per metragem and a live preview of every combination. Formula in src/lib/pricing.ts.

import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { formatPrice, parsePrice, splitOptions } from '@/lib/format'
import {
  MAX_TIERS,
  PriceTier,
  PricedProduct,
  formatKg,
  formatAdjustment,
  parseLengthMeters,
  parseSignedNumber,
  priceWithTier,
  rollWeightKg
} from '@/lib/pricing'
import type { ProductFormValues } from '../actions'

type TierRow = ProductFormValues['priceTiers'][number]

const MAX_PREVIEW_ROWS = 60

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

/** Typed text → numbers, ignoring blanks and anything that can't be read (for the live preview only). */
function toNumbers(map: Record<string, string>): Record<string, number> {
  const out: Record<string, number> = {}
  for (const [k, v] of Object.entries(map)) {
    const n = parseSignedNumber(String(v).replace('%', ''))
    if (n !== null) out[k] = n
  }
  return out
}

function SmallTable({ children }: { children: React.ReactNode }) {
  return (
    <div className='overflow-x-auto rounded-lg border'>
      <table className='w-full text-sm'>{children}</table>
    </div>
  )
}

/**
 * Pricing by weight: price tables (Varejo, Atacado…) in R$/kg, tubete weight per width (added to the
 * roll weight) and a discount % per metragem. A preview shows the resulting price of every combination.
 */
export function PriceTiersField({
  rows,
  onChange,
  tubeWeights,
  onTubeWeightsChange,
  lengthDiscounts,
  onLengthDiscountsChange,
  sizeOptions,
  weightOptions,
  lengthOptions
}: {
  rows: TierRow[]
  onChange: (rows: TierRow[]) => void
  tubeWeights: Record<string, string>
  onTubeWeightsChange: (value: Record<string, string>) => void
  lengthDiscounts: Record<string, string>
  onLengthDiscountsChange: (value: Record<string, string>) => void
  sizeOptions: string
  weightOptions: string
  lengthOptions: string
}) {
  const update = (index: number, field: keyof TierRow, value: string) =>
    onChange(rows.map((row, i) => (i === index ? { ...row, [field]: value } : row)))

  const sizes = splitOptions(sizeOptions)
  const weights = splitOptions(weightOptions)
  const lengths = splitOptions(lengthOptions)
  // Shortest metragem first: it is the base price (no discount)
  const lengthsByMeters = [...lengths].sort(
    (a, b) => (parseLengthMeters(a) ?? Infinity) - (parseLengthMeters(b) ?? Infinity)
  )
  const tiers = previewTiers(rows)
  const preview: PricedProduct = {
    price: 0,
    priceTiers: tiers,
    tubeWeights: toNumbers(tubeWeights),
    lengthDiscounts: toNumbers(lengthDiscounts)
  }

  const combos: { label: string; options: { size: string; weight: string; length: string } }[] = []
  for (const w of weights)
    for (const size of sizes)
      for (const length of lengthsByMeters)
        combos.push({ label: `${size} × ${length} · ${w}`, options: { size, weight: w, length } })
  const unreadable = combos.filter((c) => rollWeightKg(c.options) === null)
  const missing = [
    !sizes.length && 'Larguras',
    !weights.length && 'Gramaturas',
    !lengths.length && 'Metragens'
  ].filter(Boolean)

  return (
    <div className='space-y-8'>
      <div className='rounded-md bg-muted/60 p-3 text-sm text-muted-foreground'>
        Preço de cada bobina ={' '}
        <strong>(peso do papel + tubete) × R$ por kg da tabela − desconto da metragem</strong>. Peso do papel
        = largura × metragem × gramatura. Ex: 70cm × 100m × 20g/m² = 1,4 kg + tubete 0,15 kg = 1,55 kg × R$
        18,00 = R$ 27,90. A tabela muda sozinha conforme a quantidade que o cliente coloca no carrinho.
      </div>

      {/* Price tables */}
      <div className='space-y-3'>
        <h3 className='font-semibold'>Tabelas de preço</h3>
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
      </div>

      {/* Tubete (tara) per width */}
      <div className='space-y-3'>
        <div>
          <h3 className='font-semibold'>Tubete (tara) por largura</h3>
          <p className='text-sm text-muted-foreground'>
            Peso do tubete que vai dentro da bobina, em kg. É somado ao peso do papel. Deixe em branco se não
            houver.
          </p>
        </div>
        {sizes.length === 0 ? (
          <p className='text-sm text-muted-foreground'>Preencha as Larguras acima.</p>
        ) : (
          <SmallTable>
            <thead className='bg-muted/60 text-left'>
              <tr>
                <th className='p-2 font-medium'>Largura</th>
                <th className='p-2 font-medium'>Peso do tubete (kg)</th>
              </tr>
            </thead>
            <tbody>
              {sizes.map((size, index) => (
                <tr
                  key={size}
                  className='border-t'>
                  <td className='p-2'>
                    <label htmlFor={`tube-${index}`}>{size}</label>
                  </td>
                  <td className='p-2'>
                    <Input
                      id={`tube-${index}`}
                      inputMode='decimal'
                      className='h-9 max-w-[140px]'
                      placeholder='Ex: 0,15'
                      value={tubeWeights[size] ?? ''}
                      onChange={(e) => onTubeWeightsChange({ ...tubeWeights, [size]: e.target.value })}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </SmallTable>
        )}
      </div>

      {/* Discount per metragem */}
      <div className='space-y-3'>
        <div>
          <h3 className='font-semibold'>Desconto por metragem</h3>
          <p className='text-sm text-muted-foreground'>
            A menor metragem é o preço base. Informe o desconto (%) para as metragens maiores. Para deixar uma
            metragem mais cara, use um número negativo (ex: -10 = 10% mais caro). Vale para todas as tabelas.
          </p>
        </div>
        {lengths.length === 0 ? (
          <p className='text-sm text-muted-foreground'>Preencha as Metragens acima.</p>
        ) : (
          <SmallTable>
            <thead className='bg-muted/60 text-left'>
              <tr>
                <th className='p-2 font-medium'>Metragem</th>
                <th className='p-2 font-medium'>Desconto (%) · negativo = acréscimo</th>
              </tr>
            </thead>
            <tbody>
              {lengthsByMeters.map((length, index) => (
                <tr
                  key={length}
                  className='border-t'>
                  <td className='p-2'>
                    <label htmlFor={`discount-${index}`}>{length}</label>
                  </td>
                  <td className='p-2'>
                    <Input
                      id={`discount-${index}`}
                      inputMode='decimal'
                      className='h-9 max-w-[140px]'
                      placeholder={index === 0 ? 'Base (0)' : 'Ex: 5'}
                      value={lengthDiscounts[length] ?? ''}
                      onChange={(e) =>
                        onLengthDiscountsChange({ ...lengthDiscounts, [length]: e.target.value })
                      }
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </SmallTable>
        )}
      </div>

      {/* Preview */}
      <div className='space-y-2'>
        <h3 className='font-semibold'>Prévia dos preços por bobina</h3>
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
                Não consegui ler: {unreadable.map((c) => c.label).join('; ')}. Use valores como 70cm, 100mtrs
                e 20g/m².
              </p>
            )}
            <SmallTable>
              <thead className='bg-muted/60 text-left'>
                <tr>
                  <th className='p-2 font-medium'>Opção</th>
                  <th className='p-2 font-medium'>Peso (papel + tubete)</th>
                  <th className='p-2 font-medium'>Desc.</th>
                  {tiers.map((t) => (
                    <th
                      key={t.name + t.minQuantity}
                      className='p-2 font-medium'>
                      {t.name}
                      <span className='block text-xs font-normal text-muted-foreground'>
                        a partir de {t.minQuantity} un.
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {combos.slice(0, MAX_PREVIEW_ROWS).map((c) => {
                  const base = tiers[0] && priceWithTier(preview, c.options, tiers[0])
                  return (
                    <tr
                      key={c.label}
                      className='border-t'>
                      <td className='p-2'>{c.label}</td>
                      <td className='p-2 tabular-nums'>
                        {base?.weightKg === undefined ? (
                          '—'
                        ) : (
                          <>
                            {formatKg(base.weightKg)}
                            {base.tubeKg ? (
                              <span className='block text-xs text-muted-foreground'>
                                {formatKg(base.paperKg ?? 0)} + {formatKg(base.tubeKg)}
                              </span>
                            ) : null}
                          </>
                        )}
                      </td>
                      <td className='p-2 tabular-nums'>
                        {base?.discountPct ? formatAdjustment(base.discountPct) : '—'}
                      </td>
                      {tiers.map((t) => {
                        const priced = priceWithTier(preview, c.options, t)
                        return (
                          <td
                            key={t.name + t.minQuantity}
                            className='p-2 tabular-nums'>
                            {priced ? formatPrice(priced.unitPrice) : '—'}
                          </td>
                        )
                      })}
                    </tr>
                  )
                })}
              </tbody>
            </SmallTable>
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
