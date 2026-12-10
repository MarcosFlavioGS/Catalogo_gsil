# Pricing

All logic is in [`src/lib/pricing.ts`](../../src/lib/pricing.ts): pure functions, shared by the product
page, cart, admin preview **and** the checkout action on the server.

## Two modes per product

| Mode | When | Unit price |
|---|---|---|
| Fixed | product has no price tables (`price_tiers = []`) | `product.price` |
| By weight | product has ≥ 1 price table | formula below |

New products start in "by weight" mode.

## Formula (by weight)

```
paper kg   = largura (m) × metragem (m) × gramatura (g/m²) ÷ 1000
tubete kg  = tube_weights[largura]           (0 if not set)
unit price = (paper kg + tubete kg) × R$/kg of the active table × (1 − length_discounts[metragem] / 100)
```

Rounded to cents at the end.

**Example:** 70cm × 100mtrs × 20g/m², tubete 0,15 kg, table Varejo R$ 30/kg, 5% discount for 100mtrs:
paper = 0,7 × 100 × 20 ÷ 1000 = 1,4 kg → 1,55 kg × 30 = R$ 46,50 → × 0,95 = **R$ 44,18**.

## Price tables (Varejo / Atacado / …)

- Up to `MAX_TIERS = 6` per product, each `{name, pricePerKg, minQuantity}`.
- The first table always starts at quantity 1; the others need unique "a partir de" quantities.
- **Chosen automatically by quantity**: the active table is the one with the highest `minQuantity` reached
  by the **total quantity of that product in the cart**, across all its option combinations
  (6× 70cm + 4× 120cm = 10 → the "10+" table applies to both lines). See `priceLines`.
- The product page lists every table with its price and shows "Leve mais X para pagar o preço de Atacado".

## Tubete (tara)

Weight of the cardboard core, per largura, typed by the owner in kg (max 50). The customer pays it:
it is added to the paper weight before multiplying by R$/kg. Shown as "papel + tubete" on the product page
and in the WhatsApp message.

## Discount per metragem

A % per metragem, from `-MAX_LENGTH_SURCHARGE` (−100) to `MAX_LENGTH_DISCOUNT` (90). Intended use: shortest
metragem = 0% (base), longer rolls get a bigger discount. It applies on top of whichever table is active.

**Negative = surcharge.** `-10` makes that metragem 10% more expensive (e.g. a short roll that costs more to
produce). Typed as `-10`, `−10` or `-10%`; parsed by `parseSignedNumber`. Surcharges are deliberately
**not shown to the customer** as such (no badge, not in the discount list, not in the WhatsApp message): the
price is simply higher. The admin preview and Admin → Pedidos show them as `+10%` (`formatAdjustment`).

## Parsing the option texts

The owner types options freely; the parser accepts:

| Option | Examples accepted | Unit if omitted |
|---|---|---|
| Largura | `70cm`, `91,4cm`, `1,20m`, `600mm`, `70` | cm |
| Metragem | `100m`, `100mt`, `100mts`, `100mtrs`, `1.000 metros`, `250` | m |
| Gramatura | `20g/m²`, `20 g`, `20gr`, `20grs/m2`, `20 gramas`, `20gsm`, `20` | g/m² |

Numbers use pt-BR formats (`1.000` = thousand, `91,4` = decimal). If any combination can't be read,
the admin form refuses to save and lists the unreadable combinations ("Não consegui ler: …").
Duplicated options (e.g. `100cm` twice) are flagged too.

## Where prices are trusted

- The browser shows prices for convenience only.
- `placeOrder` (server) reloads each product and recomputes every line with `priceLines`. Unknown
  products, bad quantities (< 1 or > 100 000) or > 50 lines are rejected.
- `products.price` stores `startingPrice()` (cheapest combination, first table) for "A partir de" on
  catalog cards and for sorting; it's recomputed on every save.

## Changing the formula

Edit `pricing.ts` only. Then check: admin preview table (`price-tiers-field.tsx`), product page,
cart, WhatsApp message (`whatsapp.ts`), and the order snapshot (`checkout/actions.ts`) — they all
consume `UnitPrice` (`unitPrice, tier, weightKg, paperKg, tubeKg, discountPct`).
