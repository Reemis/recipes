# Admin

Next.js 16 administrace receptů.

## Stack

- **UI:** Tailwind 4 + shadcn/ui (styl `base-vega`, Base UI), ikony lucide-react, font Inter,
  světlý a tmavý režim přes next-themes
- **Přihlášení:** better-auth (e-mail + heslo), bez veřejné registrace
- **Formuláře:** react-hook-form + zod, wrappery v `src/components/forms/`

## Struktura

Kód je rozdělený podle funkcí (features). `app/` jen routuje: stránky a layouty načtou data
a složí komponenty z `features/`.

```
src/
  app/
    (auth)/        # přihlášení, bez session
    (dashboard)/   # chráněné stránky, layout vyžaduje session
    api/auth/      # handler better-auth
  features/
    auth/          # přihlášení, obnova hesla, aktivace účtu z pozvánky
    dashboard/     # úvodní stránka
    profile/       # vlastní profil a změna hesla
    users/         # správa uživatelů a pozvánek
  components/      # jen sdílené napříč funkcemi
    forms/         # InputField, CheckboxField, SelectField, Form
    layout/        # AppSidebar, NavUser, ThemeMenu, PageHeader, PageContent
    ui/            # shadcn/ui
    user-avatar.tsx
  constants/       # viewports.ts (zlomy Tailwindu), media.ts (Media dotazy)
  lib/             # infrastruktura bez vazby na jednu funkci
    acl.ts         # role a oprávnění přes CASL (defineAbilityFor, subject, ROLE_LABELS)
    actions/       # actionClient, authActionClient, protectedActionClient
    auth/          # config (server), client, session (getServerSession, requireSession)
    schemas.ts     # sdílená zod pole (id, e-mail, jméno, heslo)
    date.ts        # siteDate (datum a čas v Europe/Prague)
    files/         # nahrávání, úložiště, varianty obrázků přes Sharp, obsluha /api/files
    urls.ts        # všechny cesty
  env.ts
  proxy.ts         # bez session cookie přesměruje na /login
log/mails/          # e-maily uložené místo odeslání (EMAIL_TRANSPORT=log), v gitu ignorované
scripts/
  create-user.ts   # pnpm user:create <e-mail> <heslo> <jméno>
test/               # pomocné soubory Vitestu
```

Vnitřek funkce (jen to, co potřebuje):

```
features/<funkce>/
  components/      # komponenty a formuláře funkce
  actions.ts       # server akce ('use server')
  actions.test.ts
  schema.ts        # zod schémata formulářů a akcí
  constants.ts     # popisky, výčty, volby selectů
  hooks/  lib/     # až když budou potřeba
```

- Funkce neimportuje z jiné funkce. Co potřebují dvě funkce, patří do `components/` nebo `lib/`.
- Nová část administrace (recepty, kategorie) = nová složka ve `features/` a stránka v `app/`.
- Názvy souborů kebab-case, jako komponenty shadcn.

## Přihlášení

- Účty vznikají jen pozvánkou (`/users` → Pozvat, odkaz platí 7 dní, token v DB jen jako hash,
  na jeden e-mail jedna pozvánka) nebo skriptem `pnpm user:create` (zakládá Superadmina,
  existující účet jen povýší). Registrace přes HTTP vrací 403.
- `autoSignIn: false`: aktivace účet založí, ale nepřihlásí. better-auth pak u existujícího e-mailu
  nevrací chybu, ale úspěch s vymyšleným uživatelem, proto aktivace ověřuje, že účet opravdu vznikl.
- Rate limit v DB (`rate_limits`): přihlášení 5× za minutu, změna hesla 5× za minutu, ostatní
  100× za minutu. Platí jen pro volání z prohlížeče, `auth.api` ze serveru ho obchází. Proto
  změna hesla jde přes `changePassword` z `@/lib/auth/client`, ne server akcí.
- Uživatel s `deletedAt` se nepřihlásí a `getServerSession` jeho session nevrátí. `lastLoginAt`
  se ukládá při přihlášení (ne při nové session po změně hesla).
- Tokeny ověření (odkazy pro obnovu hesla) jsou v DB jen jako hash (`verification.storeIdentifier`).
- `callbackUrl` po přihlášení jen přes `sanitizeRedirect` (ochrana proti open redirectu).
- Zapomenuté heslo: odkaz platí 1 hodinu, žádost 3× za minutu, po změně hesla se zruší všechny
  session. Odpověď je stejná pro existující i neexistující e-mail, odeslání běží bez `await`.
- Při nasazení za proxy nastavit `advanced.ipAddress.trustedProxies`, jinak better-auth
  IP z `x-forwarded-for` s více adresami ignoruje a rate limit nemá IP.

## Soubory

Nahrané soubory a varianty obrázků na vyžádání, adresy a typy sdílí `@repo/files`.

- **Úložiště** na disku (`FILES_STORAGE_DIR`, výchozí `apps/admin/storage`, v gitu ignorované):
  `originals/ab/cd/<uuid>/<název>` a `cache/` pro varianty a pracovní kopie. Na serveru musí ležet
  na trvalém disku a patří do záloh.
- **Tabulka `files`** (`hashPath`, SHA-256, typ, rozměry, kontext, kdo nahrál) a
  `file_previous_paths`. Kontext (`FILE_CONTEXTS` v `@repo/db/schema`) určuje povolené typy
  (`lib/files/config.ts`).
- **Adresa varianty** (`getFileUrl` z `@repo/files`): `/api/files/ab/cd/<uuid>/foto.160x160.cover.webp`.
  Transformace v názvu: rozměr (`160x160`, `800x`, `x600`), výřez v procentech (`crop_x_y_w_h`,
  záporné a nad 100 = průhledné plátno), fit (`cover`, `contain`, `inside`, `exact`), kvalita
  (`q80`) a formát z přípony (`webp`, `jpg`, `png`, `avif`). Výchozí WebP, kvalita 85, `inside`.
- **Varianta vznikne při prvním požadavku** (výřez, zmenšení bez zvětšování, formát), uloží se do
  cache a jde ven s `immutable` na rok. Velké obrázky (nad 2560 px) mají pracovní kopii, varianty
  vznikají z ní. Routa je veřejná: strop rozměru 4096 px, 100 Mpx, kontrola výřezu a názvu.
- **Nahrání** (`storeUpload`): typ podle obsahu (ne přípony), strop 15 MB, rozlišení, název.
  Avatarům se odstraní metadata (EXIF s polohou). Záznam v DB zakládá volající, při chybě obsah
  z disku smaže (`removeStored`).
- **Nahrazení obsahu** (`replaceFile`): soubor si nechá ID, nový obsah dostane nový `hashPath`,
  starý se zapíše do `file_previous_paths` a jeho adresy (i varianty) vrací 307 na nový. Starý
  obsah se z disku smaže hned.
- **Avatar** v profilu: soubor a výřez v `users.avatar_file_id` a `users.avatar_crop`, adresa
  varianty 256 px v `users.image` (čte ji session i `UserAvatar`). Nahrání jde přes route
  `/api/profile/avatar` (`multipart/form-data`, server akce mají limit těla 1 MB), soubor se
  odešle až s výřezem. Starý soubor avataru se smaže.

## Oprávnění

- Role `SUPERADMIN` a `ADMIN` (sloupec `users.role`), pravidla v `lib/acl.ts` přes CASL
  (`@casl/ability`): Superadmin smí u uživatelů vše, Admin jen číst.
- Server akce s oprávněním přes `protectedActionClient('update', 'User')`, stránky přes
  `defineAbilityFor({ id: user.id, role: toUserRole(user.role) })`. Kontrola v UI (skryté
  tlačítko) je jen pohodlí, rozhoduje server akce.
- Pravidla pro konkrétní záznam (sebe nejde deaktivovat, změnit si roli ani vygenerovat odkaz pro
  obnovu hesla) jsou podmínky v `lib/acl.ts`. Kontrolují se se záznamem a polem:
  `ctx.ability.cannot('update', subject('User', { id }), 'role')` (deaktivace = `'deletedAt'`,
  heslo = `'password'`). Kontrola jen typu `'User'` podmínky ignoruje.
- Uživatele nejde smazat, jen deaktivovat (zůstává u dat, která vytvořil). Vždy musí zůstat
  aspoň jeden aktivní Superadmin, hlídá to `users.updateUser` a `users.deactivateUser` v transakci.
- Když e-mail nedorazí, jde v nabídce vytvořit nový odkaz na aktivaci (nový token, starý odkaz
  přestane platit) nebo odkaz pro obnovu hesla (platí 24 hodin, jednorázový, starší odkazy
  uživatele zruší) a předat ho ručně. Protože ruší starší odkazy, vzniká až potvrzením v dialogu
  (`LinkRevealDialog`), ne kliknutím v nabídce. Pozvánku jde znovu odeslat nejvýš jednou za minutu.

## Testy

`pnpm --filter @repo/admin test` (Vitest): pravidla v `lib/acl.ts`, server akce
(`features/*/actions.test.ts`) a soubory (`lib/files/*.test.ts`: Sharp nad generovanými
obrázky, úložiště v dočasné složce).
Datová vrstva má zatím jen testy bez DB (`packages/data-access`, tokeny pozvánek).
Testy akcí mockují `@/lib/auth/session` (přihlášený uživatel a role), `@repo/data-access` a
better-auth, oprávnění jdou přes skutečné `protectedActionClient` a CASL.

## Konvence

- Cesty přes `urls` z `@/lib/urls`, nikdy natvrdo.
- Dotazy do DB přes `@repo/data-access` jmennými prostory (`users.getUserById`), ne přímo `db`
  (výjimka: konfigurace better-auth a skripty).
- Server akce: `next-safe-action`, vstup přes zod schéma ze `schema.ts` funkce, chyba pro
  uživatele jako `throw new ActionError('…')` z `@/lib/actions/safe-actions`. Jiné chyby (DB,
  knihovny) uživatel neuvidí, dostane obecnou hlášku a chyba se zaloguje. Na klientu `useAction`
  a toast ze `sonner`.
- Texty pro uživatele vykáním nebo neosobně („Vlastní roli nelze změnit“), ne tykáním.
- V kódu, který se dostane do prohlížeče (komponenty, schémata formulářů, `lib/acl`), brát typy
  a konstanty z `@repo/db/schema`, ne z `@repo/db`: ten s sebou nese databázového klienta (`pg`).
- Drizzle operátory (`eq`, `and`, …) importovat z `@repo/db`, ne z `drizzle-orm`
  (pnpm jinak může načíst druhou instanci a typy nesedí).
- Zamčené pole ve formuláři přes `disabledReason` (např. `SelectField`): pole se vypne a pod ním
  se ukáže zámek s důvodem. Nevypínat pole bez vysvětlení.
- Base UI: místo `asChild` prop `render`. `<Link>` v `<Button>` s `nativeButton={false}`.
- Nové shadcn komponenty: `npx shadcn@latest add <komponenta>`.
- Barva značky: `bg-brand`, `text-brand`, `brand-dark` (v `globals.css`).
- Tailwind 4: hodnoty jako proměnné v `:root` a `.dark`, napojení na utility v `@theme inline`,
  vlastní utility přes `@utility`. Rozdíly světlého a tmavého režimu patří do tokenů, ne do
  tříd `dark:` v komponentách. Vlastní utilita nesmí začínat jako barevná (`bg-…`, `text-…`),
  jinak ji `cn` (tailwind-merge) vyhodnotí jako barvu a zahodí jinou třídu.
- Dialogy ze tří částí: `DialogHeader` (jen titulek, lišta s linkou), `DialogBody` (popis
  a obsah, formulář obaluje tělo i patičku) a `DialogFooter` (tlačítka se `size="sm"`). Stejně
  `AlertDialogHeader` / `AlertDialogBody` / `AlertDialogFooter`. Ztmavení `bg-overlay`, stín
  `shadow-dialog` (tokeny v `globals.css`).
- Dialog vykreslovat vždy a řídit ho jen `open`, ne podmínkou `{open ? <Dialog/> : ''}`, jinak se
  nepřehraje animace zavření. Formulář a výsledek akce čistit v `onOpenChangeComplete`.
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
