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
    categories/    # kategorie receptů (dvě úrovně)
    tags/          # štítky receptů s barvou
    foods/         # suroviny (název, skupina, obvykle doma)
  components/      # jen sdílené napříč funkcemi
    forms/         # InputField, CheckboxField, SelectField, Form, FormSubmitButton
    layout/        # AppSidebar, NavUser, ThemeMenu, PageHeader, PageContent
    ui/            # shadcn/ui
    empty-state.tsx   # prázdný výpis
    row-actions.tsx   # nabídka na konci řádku tabulky
    delete-dialog.tsx
    filtered-search/  # hledání a filtry v jednom poli
    data-table/       # tabulka podle sloupců, řazení, stránkování
    entity-list/      # výpis: filtr + tabulka + prázdné stavy
    status-label.tsx  # popisek tlačítka podle stavu akce
    user-avatar.tsx
  constants/       # viewports.ts (zlomy Tailwindu), media.ts (Media dotazy)
  lib/             # infrastruktura bez vazby na jednu funkci
    acl.ts         # role a oprávnění přes CASL (defineAbilityFor, subject, ROLE_LABELS)
    actions/       # defineAction, definePublicAction, ActionError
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
  cleanup-files.ts # pnpm files:cleanup [--delete], obsah úložiště bez záznamu v DB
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
  změna hesla jde přes `changePassword` z `@/lib/auth/client`, ne server akcí. Dialog má dva kroky:
  současné heslo napřed ověří `verifyPasswordAction` (vlastní limit 5× za minutu na uživatele).
- Uživatel s `deletedAt` se nepřihlásí a `getServerSession` jeho session nevrátí. `lastLoginAt`
  se ukládá při přihlášení (ne při nové session po změně hesla).
- Tokeny ověření (odkazy pro obnovu hesla) jsou v DB jen jako hash (`verification.storeIdentifier`).
- `callbackUrl` po přihlášení jen přes `sanitizeRedirect` (ochrana proti open redirectu).
- Zapomenuté heslo: odkaz platí 1 hodinu, žádost 3× za minutu, po změně hesla se zruší všechny
  session. Odpověď je stejná pro existující i neexistující e-mail, odeslání běží bez `await`.
- **Změna e-mailu** (jen vlastní, v profilu): serverová akce `requestEmailChangeAction` ověří
  heslo znovu (limit 5 pokusů za hodinu na uživatele, `rateLimits.hitRateLimit`), pak better-auth
  pošle potvrzení na současnou adresu a po něm ověření na novou. E-mail se změní až po obojím,
  potom se odhlásí ostatní zařízení a na starou adresu přijde upozornění (`lib/auth/email-change.ts`).
  Odkazy platí 30 minut a jen poslední nezrušená žádost (`users.pending_email` a
  `email_change_requested_at` proti `iat` tokenu): zrušení, nová žádost, změna i obnova hesla
  a deaktivace starší odkazy zneplatní. HTTP cesty `/change-email`, `/send-verification-email`
  a `/update-user` jsou zakázané. Změna vyžaduje ověřený e-mail (`email_verified`), nastavuje
  ho aktivace z pozvánky a `user:create`.
- Při nasazení za proxy nastavit `advanced.ipAddress.trustedProxies`, jinak better-auth
  IP z `x-forwarded-for` s více adresami ignoruje a rate limit nemá IP.

## Soubory

Nahrané soubory a varianty obrázků na vyžádání, adresy a typy sdílí `@repo/files`.

- **Úložiště** na disku (`FILES_STORAGE_DIR`, výchozí `apps/admin/storage`, v gitu ignorované,
  v produkci povinné): `originals/ab/cd/<uuid>/<název>` a `cache/` pro varianty a pracovní kopie
  (`cache/ab/cd/<uuid>/base/2560.webp`). Na serveru musí ležet na trvalém disku a patří do záloh.
- **Tabulka `files`** (`hashPath`, SHA-256, typ, rozměry, kontext, kdo nahrál) a
  `file_previous_paths`. Kontext (`FILE_CONTEXTS` v `@repo/db/schema`) určuje povolené typy
  (`lib/files/config.ts`), zatím jen JPEG, PNG a WebP.
- **Adresa varianty** (`getFileUrl` z `@repo/files`): `/api/files/ab/cd/<uuid>/foto.160x160.cover.webp`.
  Transformace v názvu: rozměr (`160x160`, `800x`, `x600`), výřez v procentech (`crop_x_y_w_h`,
  záporné a nad 100 = průhledné plátno), fit (`cover`, `contain`, `inside`, `exact`), kvalita
  (`q80`, u PNG se vynechává) a formát z přípony (`webp`, `jpg`, `png`, `avif`). Výchozí WebP,
  kvalita 85, `inside`. Jen převod formátu je samotná přípona (`foto.avif`).
- **Varianta vznikne při prvním požadavku** (výřez, zmenšení bez zvětšování, formát), uloží se do
  cache a jde ven s `immutable` na rok. Velké obrázky (nad 2560 px) mají pracovní kopii, varianty
  vznikají z ní. Routa je veřejná, proto: strop rozměru 4096 px a 100 Mpx, kontrola výřezu
  a názvu, tvar `ab/cd/<uuid>` před dotazem do DB, nejvýš 2 varianty se generují souběžně
  (fronta 20, pak 503) a do cache se uloží nejvýš 100 variant jednoho souboru (další se jen vrátí).
  Selhání zápisu do cache odpověď neshodí.
- **Nahrání** (`storeUpload`): typ podle obsahu (ne přípony), strop 15 MB, rozlišení podle
  kontextu (avatar 50 Mpx), název nejvýš 180 B. Prázdný a poškozený obrázek se odmítne.
  Avatarům se odstraní metadata (EXIF s polohou).
- **Nahrazení obsahu** (`replaceFile`): soubor si nechá ID, nový obsah dostane nový `hashPath`,
  starý se zapíše do `file_previous_paths` a jeho adresy (i varianty) vrací 307 na nový. Starý
  obsah se z disku smaže hned. Uložené adresy variant (`users.image`) musí přepsat volající.
- **Mazání je tvrdé** (bez `deletedAt`): `deleteStoredFile` maže obsah z disku uvnitř transakce,
  při selhání záznam zůstane a mazání jde zopakovat. Používaný soubor smazat nejde (cizí klíče
  s `restrict`). Obsah bez záznamu (pád procesu mezi zápisem na disk a do DB) najde
  `pnpm --filter @repo/admin files:cleanup`, smaže ho s `--delete` (jen starší než hodina).
- **Avatar** v profilu: soubor a výřez v `users.avatar_file_id` a `users.avatar_crop`, adresa
  varianty 256 px v `users.image` (čte ji session i `UserAvatar`). Nahrání jde přes route
  `/api/profile/avatar` (`multipart/form-data`, server akce mají limit těla 1 MB, tělo nad 15 MB
  odmítne podle `Content-Length`), soubor se odešle až s výřezem. Záznam souboru a nastavení
  avataru jsou v jedné transakci, změna výřezu čte soubor pod zámkem uživatele. Starý soubor
  avataru se smaže. better-auth `/update-user` je přes HTTP zakázaný (obešel by validaci).
- **Dialog výřezu** (`avatar-crop-dialog.tsx`, react-easy-crop): výřez se počítá z polohy
  a přiblížení (ne z `onCropAreaChange`, ten by každý pohyb vykreslil dvakrát), fotka nad 2048 px
  se pro dialog zmenší v prohlížeči. Dialog nemá zvětšovací animaci (cropper by změřil menší
  plochu) a čtverec cropperu má `minHeight: 0` (jinak by se fotka na výšku zacyklila).

## Oprávnění

- Role `SUPERADMIN` a `ADMIN` (sloupec `users.role`), pravidla v `lib/acl.ts` přes CASL
  (`@casl/ability`): Superadmin smí u uživatelů vše, Admin jen číst. Kategorie, štítky
  a suroviny spravují obě role.
- Server akce s oprávněním přes `defineAction` (viz Konvence), stránky přes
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
Uložení avataru a jeho routa mají testy v `features/profile/avatar.test.ts` a
`app/api/profile/avatar/route.test.ts`.
Změna e-mailu: `features/profile/actions.test.ts` a `lib/auth/email-change.test.ts`.
Datová vrstva má zatím jen testy bez DB (`packages/data-access`, tokeny pozvánek).
Testy akcí mockují `@/lib/auth/session` (přihlášený uživatel a role), `@repo/data-access` a
better-auth, oprávnění jdou přes skutečné `defineAction` a CASL. `lib/actions/define-action.test.ts`
hlídá, že každá akce ve `features/*/actions.ts` vzniká přes `defineAction` (veřejné jsou vyjmenované).

## Konvence

- Cesty přes `urls` z `@/lib/urls`, nikdy natvrdo.
- Dotazy do DB přes `@repo/data-access` jmennými prostory (`users.getUserById`), ne přímo `db`
  (výjimka: konfigurace better-auth a skripty).
- Server akce vždy přes `defineAction({ name: 'users.update', permission: ['update', 'User'] })`,
  akce nad vlastním účtem `permission: 'signed-in'`, bez přihlášení jen `definePublicAction`.
  Jméno (`doména.operace`) je v logu chyb. Dál `next-safe-action`: vstup přes zod schéma ze `schema.ts` funkce, chyba pro
  uživatele jako `throw new ActionError('…')` z `@/lib/actions/define-action`. Jiné chyby (DB,
  knihovny) uživatel neuvidí, dostane obecnou hlášku a chyba se zaloguje. Na klientu `useAction`
  a toast ze `sonner`.
- Texty pro uživatele vykáním nebo neosobně („Vlastní roli nelze změnit“), ne tykáním.
- V kódu, který se dostane do prohlížeče (komponenty, schémata formulářů, `lib/acl`), brát typy
  a konstanty z `@repo/db/schema`, ne z `@repo/db`: ten s sebou nese databázového klienta (`pg`).
- Drizzle operátory (`eq`, `and`, …) importovat z `@repo/db`, ne z `drizzle-orm`
  (pnpm jinak může načíst druhou instanci a typy nesedí).
- Zamčené pole ve formuláři přes `disabledReason` (např. `SelectField`): pole se vypne a pod ním
  se ukáže zámek s důvodem. Nevypínat pole bez vysvětlení.
- Tlačítko akce s čekáním: ve formuláři `FormSubmitButton` (`isBusy`, `busyLabel`), jinde
  `StatusLabel` uvnitř tlačítka (`status`, `labels`, `busyStatus`), ne ruční
  `{isPending ? 'Ukládání…' : 'Uložit'}`. Tlačítko zamknout hned (`disabled`), čekací popisek se
  ukáže až po 500 ms. Jiný ukazatel čekání přes `useDelayedBusy`
  z `@repo/hooks`.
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
- Barva štítku: `{...tagColorProps(color)}` na prvku a `bg-tag-bg text-tag-text` (plná barva
  `bg-tag-swatch`). Barva je z palety `TAG_COLORS` v `@repo/db/schema`, nebo vlastní `#rrggbb`
  (výběr přes `react-colorful`). Světlost textu a pozadí dopočítá `globals.css`. Štítek
  vykresluje `TagBadge`.
- Výpisy jako `Table` přes celou šířku, akce řádku v nabídce `RowActions`, prázdný výpis `EmptyState`.
- Výpis s filtrem: `EntityList` z `@/components/entity-list`, vzor `features/foods`. Sloupce jsou
  v `*-columns.tsx`, hodnota v buňce, která kliknutím filtruje, přes `EntityListFilterValue`.
  Konfigurace (`ListUrlConfig`: tokeny, řazení) je v `features/*/list.ts`, protože ji potřebuje
  i stránka pro `parseListState`. Režimy:
  - **klient** (`client`): všechna data v prohlížeči, porovnání přes `matchValue`,
    `matchMultiSelect`, `matchNumber`, `matchDate`,
  - **hybrid** (`client.searchTerm`): navíc hledá výraz na serveru v polích, která výpis nemá,
  - **server** (`server.fetchPage`): po stránkách přes server akci, podmínky staví
    `buildFilterConditions` z `@/lib/filters/server`. Tokeny od klienta ověřit přes `parseTokens`.

  Patička: velikost stránky (50 až 500 nebo vše), stránky a počet záznamů (`countForms`).
  Klient a server musí filtrovat stejně, změnu operátoru dělat v `client-filter.ts` i `server.ts`.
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
