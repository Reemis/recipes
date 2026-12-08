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
```

Node 24 podle `.nvmrc`.

## Konvence

- Commit messages česky, Conventional Commits (`<type>(<scope>): popis`).
- Interní balíčky v `packages/*` jako `@repo/<název>`.

## TypeScript

Celé repo má `typescript ~6.0`. typescript-eslint zatím podporuje jen TS `<6.1`,
na TS 7 přejít, až ho podpoří.
