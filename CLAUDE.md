# CLAUDE.md

Recepty: osobní aplikace pro správu receptů. Monorepo (pnpm workspaces + Turborepo),
Next.js 16, React 19, Tailwind 4. Začínáme administrací (`apps/admin`).

## Příkazy

```bash
pnpm dev          # admin na :3001 (port přes ADMIN_PORT)
pnpm build
pnpm lint
pnpm type-check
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
- Soft delete: `deletedAt`, čtení filtrovat `isNull(table.deletedAt)`.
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
  lib/send.ts                     # odesílání, pojistky a ukládání .eml
```

- Šablona skládá jen komponenty, mezery přes `Stack gap`, styly patří do `*.styles.ts`.
- Obrázky e-mailu leží v `apps/admin/public/email/` jako PNG a jsou vyjmenované v typu `EmailAsset`
  (`utils/asset.ts`), v šabloně přes `asset('…')`
  (absolutní adresa z `NEXT_PUBLIC_ADMIN_URL`). Náhled je ukáže jen při běžícím adminu.
- Šířku sloupce a vodorovné odsazení (gutter) drží jen `Container`, ostatní komponenty mají
  jen svislé odsazení.
- Šablona má `PreviewProps` a default export kvůli náhledu (`pnpm --filter @repo/email email:dev`).
- Lokálně `EMAIL_TRANSPORT=log`, e-maily se jen uloží jako `.eml` do `log/mails/` aplikace.
  Odeslání vyžaduje `EMAIL_TRANSPORT=smtp` a `EMAIL_SENDING_ENABLED=true`.

## Konvence

- Commit messages česky, Conventional Commits (`<type>(<scope>): popis`).
- Interní balíčky v `packages/*` jako `@repo/<název>`.

## TypeScript

Celé repo má `typescript ~6.0`. typescript-eslint zatím podporuje jen TS `<6.1`,
na TS 7 přejít, až ho podpoří.
