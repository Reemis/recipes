# Admin

Next.js 16 administrace receptů.

## Stack

- **UI:** Tailwind 4 + shadcn/ui (styl `base-vega`, Base UI), ikony lucide-react, font Inter,
  světlý a tmavý režim přes next-themes
- **Přihlášení:** better-auth (e-mail + heslo), bez veřejné registrace
- **Formuláře:** react-hook-form + zod, wrappery v `src/components/forms/`

## Struktura

```
src/
  app/
    (auth)/        # přihlášení, bez session
    (dashboard)/   # chráněné stránky, layout vyžaduje session
    api/auth/      # handler better-auth
  constants/       # viewports.ts (zlomy Tailwindu), media.ts (Media dotazy)
  components/
    forms/         # InputField, CheckboxField, Form
    layout/        # AppSidebar, NavUser, ThemeMenu, PageHeader
    ui/            # shadcn/ui
  features/<doména>/
    components/
    form/
    schema.ts
  lib/
    auth/          # config (server), client, session (getServerSession, requireSession)
    date.ts        # siteDate (datum a čas v Europe/Prague)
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
- Tailwind 4: hodnoty jako proměnné v `:root` a `.dark`, napojení na utility v `@theme inline`,
  vlastní utility přes `@utility`. Rozdíly světlého a tmavého režimu patří do tokenů, ne do
  tříd `dark:` v komponentách. Vlastní utilita nesmí začínat jako barevná (`bg-…`, `text-…`),
  jinak ji `cn` (tailwind-merge) vyhodnotí jako barvu a zahodí jinou třídu.
- Karta s obsahem: `bg-inset surface-glow`, tokeny `--inset`, `--inset-glow`, `--inset-ring`.
- Zlomy: výchozí Tailwind (`sm` 640, `md` 768, `lg` 1024, `xl` 1280, `2xl` 1536). V JS
  `Viewports` / `Media` z `@/constants` se stejnými hodnotami a `useMediaQuery(Media.mdDown)`
  z `@repo/hooks`, ať se JS a třídy `md:` přepínají na stejné šířce.
- Datum a čas jen přes `siteDate` z `@/lib/date` (`@repo/date`, zóna `Europe/Prague`), nikdy
  `toLocaleDateString` ani `toISOString().slice(0, 10)`. Server běží v UTC.
- Stavy (úspěch, varování, info, chyba): `<Alert variant="success|warning|info|destructive">`,
  jinde dvojice `bg-{tón}-bg text-{tón}-text` (drží kontrast). Krátká oznámení po akci přes
  `toast.success(…)` / `toast.error(…)` ze `sonner`, `Toaster` je v kořenovém layoutu.
- Texty česky s diakritikou.

## Úpravy shadcn/ui

**Každou úpravu komponenty v `src/components/ui/` zapsat do
[`docs/SHADCN_CUSTOMIZATIONS.md`](docs/SHADCN_CUSTOMIZATIONS.md).** Při aktualizaci
komponenty se soubor přepíše a bez záznamu by se úprava ztratila.
