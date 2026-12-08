# Site texts and developer credit

## Editable site texts (Admin → Textos do site)

Stored in `site_settings` (one JSON row), read with `getSettings()` (cached, tag `settings`), passed to
client components through `<SettingsProvider>` / `useSettings()`.

Fields (`SETTINGS_FIELDS` in `src/lib/site-settings.ts`):

| Section | Key | Used in |
|---|---|---|
| Empresa | `companyName` | header, page titles, messages |
| Empresa | `whatsappPhone` | every WhatsApp button and the order destination. Stored as `55` + DDD + number (validated `^55\d{10,11}$`); typed as `(11) 2451-3366` is normalized |
| Empresa | `storeUrl` | link to the online store (header, footer, contact) |
| Empresa | `email`, `address` | contact page and footer (optional); `address` is also shown as the pickup address for Retirada |
| Catálogo | `catalogTitle`, `catalogSubtitle` | catalog header |
| Página "Sobre" | `aboutIntro`, `aboutText`, `aboutCta` | `/about` |
| Contato | `contactIntro` | `/contact` |
| Mensagem de pedido | `orderGreeting`, `orderClosing` | start/end of the WhatsApp order message |
| Mensagem de pedido | `deliveryNote` | freight warning in checkout and message |

**Adding a field:** add it to `SiteSettings`, `DEFAULT_SETTINGS` and `SETTINGS_FIELDS` in
`site-settings.ts`, then use it via `getSettings()` (server) or `useSettings()` (client). No migration needed.

## Developer credit (footer)

Configured in the repo, not in the admin: [`src/config/site-credit.json`](../../src/config/site-credit.json).

```json
{
  "enabled": true,
  "label": "Desenvolvido por",
  "name": "MFDev",
  "url": "https://wa.me/5511970954571?text=…",
  "logoUrl": "/mfdev-logo.png"
}
```

- Hidden when `enabled` is false or `name` is empty.
- `url` is optional and must be `https://`; without it the name is plain text. Opens in a new tab.
- `logoUrl`: a file in `/public` (starts with `/`) or an `https://` URL; empty = no logo.
- Validation lives in `src/config/site-credit.ts`; rendered by `DeveloperCredit` in
  `src/components/ui/footer/footer.tsx` (logo 28×28).
- Logo source: `public/mfdev-logo.svg` (editable). Export the PNG with
  `rsvg-convert -w 512 -h 512 public/mfdev-logo.svg -o public/mfdev-logo.png`.
- When MFDev has a website, replace `url` with it.
