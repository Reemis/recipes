# Admin

Next.js 16 administrace receptů.

## Stack

- **UI:** Tailwind 4 + shadcn/ui (styl `base-vega`, Base UI), ikony lucide-react, font Inter
- **Přihlášení:** better-auth (e-mail + heslo), bez veřejné registrace
- **Formuláře:** react-hook-form + zod, wrappery v `src/components/forms/`

## Struktura

```
src/
  app/
    (auth)/        # přihlášení, bez session
    (dashboard)/   # chráněné stránky, layout vyžaduje session
    api/auth/      # handler better-auth
  components/
    forms/         # InputField, CheckboxField, Form
    ui/            # shadcn/ui
  features/<doména>/
    components/
    form/
    schema.ts
  lib/
    auth/          # config (server), client, session (getServerSession, requireSession)
    urls.ts        # všechny cesty
  env.ts
  proxy.ts         # bez session cookie přesměruje na /login
log/mails/          # e-maily uložené místo odeslání (EMAIL_TRANSPORT=log), v gitu ignorované
scripts/
  create-user.ts   # pnpm user:create <e-mail> <heslo> <jméno>
```

## Přihlášení

- Účty zakládá jen server (`pnpm user:create`, později pozvánka). Registrace přes HTTP vrací 403.
- Rate limit v DB (`rate_limits`): přihlášení 5× za minutu, ostatní 100× za minutu.
- Uživatel s `deletedAt` se nepřihlásí, `lastLoginAt` se ukládá při přihlášení.
- `callbackUrl` po přihlášení jen přes `sanitizeRedirect` (ochrana proti open redirectu).
- Zapomenuté heslo: odkaz platí 1 hodinu, žádost 3× za minutu, po změně hesla se zruší všechny
  session. Odpověď je stejná pro existující i neexistující e-mail, odeslání běží bez `await`.
- Při nasazení za proxy nastavit `advanced.ipAddress.trustedProxies`, jinak better-auth
  IP z `x-forwarded-for` s více adresami ignoruje a rate limit nemá IP.

## Konvence

- Cesty přes `urls` z `@/lib/urls`, nikdy natvrdo.
- Drizzle operátory (`eq`, `and`, …) importovat z `@repo/db`, ne z `drizzle-orm`
  (pnpm jinak může načíst druhou instanci a typy nesedí).
- Base UI: místo `asChild` prop `render`. `<Link>` v `<Button>` s `nativeButton={false}`.
- Nové shadcn komponenty: `npx shadcn@latest add <komponenta>`.
- Barva značky: `bg-brand`, `text-brand`, `brand-dark` (v `globals.css`).
- Texty česky s diakritikou.

## Úpravy shadcn/ui

**Každou úpravu komponenty v `src/components/ui/` zapsat do
[`docs/SHADCN_CUSTOMIZATIONS.md`](docs/SHADCN_CUSTOMIZATIONS.md).** Při aktualizaci
komponenty se soubor přepíše a bez záznamu by se úprava ztratila.
