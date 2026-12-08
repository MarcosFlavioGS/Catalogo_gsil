# Cart, checkout and orders

## Cart

- Zustand store in `src/app/store.ts`, persisted in `localStorage["gsil-cart"]`.
- A line is unique per `id | size | weight | length` (`cartLineKey`); adding the same combination
  increases the quantity.
- The store uses `skipHydration`; `<CartHydrator />` (root layout) loads it after mount, and
  `useCartHydrated()` prevents a "carrinho vazio" flash.
- Prices in the cart come from `priceCart()` (`src/lib/whatsapp.ts` → `priceLines`).

## Checkout form (`/checkout`)

Fields (validated in `src/app/checkout/validation.ts`, same function on client and server):

| Field | Rule |
|---|---|
| Razão social / nome completo | required |
| CNPJ ou CPF | required, check digits validated (`documentKind`) |
| Nome para contato | required |
| WhatsApp | required, with DDD |
| E-mail | optional, format checked |
| Entrega / Retirada | required |
| Address (if Entrega) | CEP (8 digits, autofill via ViaCEP in the browser), rua, número, complemento, bairro, cidade, UF |
| Observações | optional |

The data is remembered in `localStorage["gsil-customer"]` for the next order. A hidden `website` field is a
honeypot: if filled, the order is refused.

Entrega shows the note *"Entrega sujeito a custo a ser informado após confirmação de recebimento do pedido"*
(editable: setting `deliveryNote`).

## Submit sequence

1. Browser opens a blank window **synchronously** (so the popup isn't blocked).
2. Calls `placeOrder(customer, cart)` (server action):
   validate → load products (`getProducts()`) → recompute prices → `insertOrder` → `{ok, orderId, lines, total}`.
3. Browser builds the message with `buildOrderMessage` (includes `Pedido #id`) and points the window to
   `https://wa.me/<settings.whatsappPhone>?text=…`.
4. Cart is cleared; a confirmation screen is shown.

**Fallback:** if saving fails or takes > 6 s (`SAVE_TIMEOUT_MS`), the customer still goes to WhatsApp with
the message priced on the client (no order number). Validation errors (`invalid: true`) stop the flow and
show the error instead.

## WhatsApp message

Built in `src/lib/whatsapp.ts`: greeting (setting `orderGreeting`), order number, each item with options,
quantity, table, weight (papel + tubete), metragem discount and subtotal, total, customer data,
delivery method + address + freight note, observations, closing (setting `orderClosing`).

## Admin → Pedidos (`/admin/orders`)

- Filter by status, 30 per page, counts per status.
- Per order: customer, document, delivery/address, items with table/discount, total, date.
- Change status (`novo` → `em_contato` → `fechado` / `cancelado`), write an internal note,
  "Chamar no WhatsApp" (opens a chat with the customer), delete.
- Code: `src/app/admin/orders/*`, data access `src/lib/orders.ts`.
