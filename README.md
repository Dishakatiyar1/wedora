# Wedora

Wedora is a planned wedding management platform for couples, families, and guests. This repository currently contains the project scaffold only; product workflows and services have not been implemented.

## Technology

- Next.js App Router and TypeScript
- Tailwind CSS
- PostgreSQL and Prisma (planned)
- Better Auth (planned)
- Zod and React Hook Form (planned)
- shadcn/ui (planned)

The framework dependencies already present are listed in `package.json`. No new packages were added for this scaffold.

## Architecture

Wedora is organized as a modular monolith. App Router pages and route handlers live in `src/app/`. Thin REST route handlers will validate input, authenticate and authorize requests, then call the relevant domain module in `src/modules/`. Modules own their business rules and data access. Shared infrastructure and configuration live in `src/lib/` and `src/server/`. Client components must not access Prisma directly.

Private REST resources are workspace-scoped under `/api/v1/workspaces/[workspaceId]/`. Public wedding routes, guest-token routes, vendor-directory routes, and Better Auth routes have separate namespaces. See `docs/API_DESIGN.md` and `docs/ARCHITECTURE_DECISIONS.md`.

## Project structure

- `docs/` — product, architecture, database, API, and decision documents.
- `prisma/` — future Prisma schema and migrations; no models or migrations exist yet.
- `public/` — static, non-sensitive assets only. Private guest uploads will use object storage.
- `src/app/` — Next.js route and layout entry points. Current route files are placeholders.
- `src/components/` — shared UI, layout, and form components when UI work begins.
- `src/modules/` — business-domain boundaries; feature behavior is not implemented.
- `src/lib/` — shared configuration, validation, auth, and database integration points.
- `src/server/` — server-only authorization and shared infrastructure boundaries.
- `src/i18n/` — future English and Hindi message catalogs; locale routing is undecided.
- `tests/` — future unit, integration, and end-to-end tests.
- `stitch_wedora_wedding_saas_design_brief/` — supplied Stitch HTML references.

## Environment setup

Copy `.env.example` to `.env.local` when beginning work that needs external services, then fill in values from the selected providers. The example contains variable names and blank secret values only. Never commit `.env.local` or real credentials.

The future Prisma client integration point is `src/lib/prisma.ts`, with schema and migrations under root-level `prisma/`. Better Auth configuration will live in `src/lib/auth.ts` and its App Router handler at `src/app/api/auth/[...all]/route.ts`. These are placeholders and do not connect to a database or provide authentication.

## Development commands

Use Node.js compatible with the installed Next.js version and npm:

```bash
npm install
npm run dev
```

Available checks:

```bash
npm run lint
npm run typecheck
npm run build
```

The root page is only a scaffold marker. It does not represent a working dashboard or product feature.
