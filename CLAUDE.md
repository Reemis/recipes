# CLAUDE.md

Recepty: osobní aplikace pro správu receptů. Monorepo (pnpm workspaces + Turborepo),
Next.js 16, React 19, Tailwind 4. Začínáme administrací (`apps/admin`).

## Příkazy

```bash
pnpm dev          # admin na :3001 (port přes ADMIN_PORT)
pnpm build
pnpm lint
pnpm type-check
pnpm test         # Vitest (@repo/date, @repo/files, @repo/units, @repo/data-access, admin)
pnpm format
pnpm db:generate  # migrace ze změn schématu (packages/db/src/schema)
pnpm db:migrate
pnpm db:studio
pnpm --filter @repo/admin user:create <e-mail> <heslo> <jméno>
pnpm --filter @repo/email email:dev   # náhled e-mailových šablon na :3002
```

Admin popisuje [`apps/admin/CLAUDE.md`](apps/admin/CLAUDE.md). Při jiném portu
(`ADMIN_PORT`) upravit i `NEXT_PUBLIC_ADMIN_URL` v `.env`.

Node 24 podle `.nvmrc`.

## Databáze

PostgreSQL 18 nainstalovaný přes Homebrew (bez Dockeru), připojení přes `DATABASE_URL` v `.env`:

```bash
brew install postgresql@18
brew services start postgresql@18
createdb recipes
cp .env.example .env
pnpm db:migrate
```

- Schéma v `@repo/db`, změny vždy přes `db:generate` + `db:migrate`.
- ID: `uuidPrimaryKey()`, výchozí hodnotu generuje `uuidv7()` v PostgreSQL 18.
- Soft delete: `deletedAt`, čtení filtrovat `isNull(table.deletedAt)`. Výjimka: `files` se mažou tvrdě
  (obsah na disku, viz `apps/admin/CLAUDE.md`),
  `categories`, `tags` a `foods` také (číselníky bez historie). Kategorie mají dvě úrovně, třetí odmítne
  `categories.saveCategory` i při souběžných přesunech.
- Rozšíření `unaccent` a `pg_trgm` pro vyhledávání bez diakritiky a s překlepy.

## E-maily

`@repo/email`: šablony v React Email, odesílání přes nodemailer.

```
packages/email/src/
  components/<Komponenta>/        # index.tsx + <Komponenta>.styles.ts (Container, Button, Text, Stack…)
  layout/                         # Layout, EmailShell, Header, InternalFooter
  styles/                         # theme.ts (barvy, písma, mezery), viewports.ts + media.ts (zlomy),
                                  # compat.ts (Outlook, Apple Mail, Gmail)
  utils/                          # nbsp.ts (nezlomitelné mezery), asset.ts (adresa obrázků)
  templates/admin/                # e-maily z administrace
  templates/web/                  # e-maily z webu (zatím prázdné)
  lib/                            # config.ts, send.ts (odesílání a pojistky), log.ts (.eml)
```

- Šablona skládá jen komponenty, mezery přes `Stack gap`, styly patří do `*.styles.ts`.
- Obrázky e-mailu leží v `apps/admin/public/email/` jako PNG a jsou vyjmenované v typu `EmailAsset`
  (`utils/asset.ts`), v šabloně přes `asset('…')`
  (absolutní adresa z `NEXT_PUBLIC_ADMIN_URL`). Náhled je ukáže jen při běžícím adminu.
- Šířku sloupce a vodorovné odsazení (gutter) drží jen `Container`, ostatní komponenty mají
  jen svislé odsazení.
- Šablona má `PreviewProps` a default export kvůli náhledu (`pnpm --filter @repo/email email:dev`).
- Lokálně `EMAIL_TRANSPORT=log`, e-maily se jen uloží jako `.eml` do
  `log/mails/<rok>/<rok-měsíc>/<den>/<předmět>.<čas>.eml` aplikace.
- Odeslání vyžaduje `EMAIL_TRANSPORT=smtp` (nebo `sendmail`) a `EMAIL_SENDING_ENABLED=true`.
  Mimo `APP_ENVIRONMENT=production` dostane předmět prefix, např. `[TESTING]`.
- Nová proměnná prostředí patří i do `globalEnv` v `turbo.json`.

## Konvence

- Commit messages česky, Conventional Commits (`<type>(<scope>): popis`).
- Interní balíčky v `packages/*` jako `@repo/<název>`. Sdílené React hooky v `@repo/hooks`
  (`useMediaQuery`, `useDelayedBusy`, `useDelayedStatus`).
- `@repo/units`: pevný seznam jednotek, skloňování (`formatAmount`) a sčítání množství
  (`sumAmounts`). Lžíce s gramy sečte jen u surovin s `foods.gramsPer100Ml`, ty plní migrace
  a v administraci se needitují.
- `@repo/files`: typy a adresy souborů (`getFileUrl`, formát variant), bez Sharpu a DB, smí do
  prohlížeče i na web. Nahrávání a varianty obsluhuje admin (`apps/admin/CLAUDE.md`, Soubory).
- `@repo/data-access`: dotazy do DB (`server-only`), import přes jmenné prostory
  (`import { users } from '@repo/data-access'`). `@repo/db/schema` je schéma a konstanty bez
  připojení k DB, smí i do kódu pro prohlížeč.

## Datum a čas

`@repo/date`: okamžiky a kalendářní data přes `createDateZone` (aplikace mají `siteDate`
v `lib/date.ts`), jen `Intl`, nezávislé na zóně serveru. Testy (`pnpm test`) běží v zóně
`America/New_York`, aby výsledek nezávisel na počítači.

| Druh | Příklad | Drizzle | TypeScript |
| --- | --- | --- | --- |
| Okamžik | vytvořeno, publikováno | `timestamp(…, { withTimezone: true })` | `Date`, ve formuláři `IsoDateTime` (`…+01:00`) |
| Kalendářní datum | narozeniny, platnost „do“ | `date(…, { mode: 'string' })` | `IsoDate` (`'2027-03-15'`), nikdy `Date` |

- `new Date('2027-03-15')` je UTC půlnoc, datum převádět přes `siteDate.startOfDay`.
- Relativní čas (`před 2 dny`, `včera`) přes `siteDate.formatRelative`, vedle něj přesné datum.
- Den z okamžiku přes `siteDate.toIsoDate`, ne `toISOString().slice(0, 10)` (to je den v UTC).
- Filtr celých dnů: `siteDate.dayRange(from, to)` a dotaz `gte(start)` + `lt(end)`.
- Období (`this-week`, `last-month`…) přes `siteDate.periodDays`, vrací dny od–do včetně.
- Zod schémata pro formuláře v `@repo/date/zod` (`isoDateSchema`, `instantSchema`), ne `z.coerce.date()`.

## TypeScript

Celé repo má `typescript ~6.0`. typescript-eslint zatím podporuje jen TS `<6.1`,
na TS 7 přejít, až ho podpoří.
