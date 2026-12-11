# Wedora

Wedora is a wedding planning platform for couples, families, and guests. The public site and sample dashboard are UI prototypes; product workflows are still being implemented. PostgreSQL, Prisma, and Better Auth now have an initial persistence foundation.

## Technology

- Next.js App Router and TypeScript
- Tailwind CSS
- PostgreSQL and Prisma 7
- Better Auth with Prisma persistence
- Zod and React Hook Form (planned)
- shadcn/ui (planned)

The dependency versions are listed in `package.json`.

## Architecture

Wedora is organized as a modular monolith. App Router pages and route handlers live in `src/app/`. Thin REST route handlers will validate input, authenticate and authorize requests, then call the relevant domain module in `src/modules/`. Modules own their business rules and data access. Shared infrastructure and configuration live in `src/lib/` and `src/server/`. Client components must not access Prisma directly.

Private REST resources are workspace-scoped under `/api/v1/workspaces/[workspaceId]/`. Public wedding routes, guest-token routes, vendor-directory routes, and Better Auth routes have separate namespaces. See `docs/API_DESIGN.md` and `docs/ARCHITECTURE_DECISIONS.md`.

## Project structure

- `docs/` — product, architecture, database, API, and decision documents.
- `prisma/` — PostgreSQL schema and initial auth/workspace migration.
- `public/` — static, non-sensitive assets only. Private guest uploads will use object storage.
- `src/app/` — Next.js route and layout entry points. Current route files are placeholders.
- `src/components/` — shared UI, layout, and form components when UI work begins.
- `src/modules/` — business-domain boundaries; feature behavior is not implemented.
- `src/lib/` — shared configuration, validation, auth, and database integration points.
- `src/server/` — server-only authorization and shared infrastructure boundaries.
- `src/i18n/` — future English and Hindi message catalogs; locale routing is undecided.
- `tests/` — future unit, integration, and end-to-end tests.

## Environment setup

Follow [Database setup](docs/DATABASE_SETUP.md) to create a PostgreSQL database and configure `.env.local`, including Resend for password reset email. Keep database credentials, email keys, and auth secrets out of Git and chat.

`src/lib/prisma.ts` creates the server-only Prisma client. Better Auth is configured in `src/lib/auth.ts` and mounted at `/api/auth/[...all]`. Sign-up, sign-in, and password reset use Better Auth; reset email delivery uses Resend when its environment values are configured.

## Development commands

Use Node.js compatible with the installed Next.js version and npm:

```bash
npm install
npm run db:generate
npm run db:migrate -- --name init
npm run dev
```

Available checks:

```bash
npm run lint
npm run typecheck
npm run build
```

The initial database migration stores authentication accounts, sessions, verification records, wedding workspaces, memberships, and workspace invitations. Other product-domain tables and workflows will be added in later implementation phases.
