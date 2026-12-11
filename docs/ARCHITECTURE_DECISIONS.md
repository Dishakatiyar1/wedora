# Wedora Architecture Decisions

This log records scaffolding choices and open questions from the product, architecture, database, and API documents. Open items are not silently treated as finalized product requirements.

## Confirmed for scaffolding

| Topic | Scaffolding choice | Basis |
| --- | --- | --- |
| Application | Next.js App Router with TypeScript | System architecture and approved Phase 1 brief |
| Backend shape | REST API in a modular monolith | System architecture and API design |
| Domain boundaries | `src/modules/` | System architecture; module structure is established without feature code |
| Database files | Root-level `prisma/` | Explicit Phase 1 instruction |
| Private API paths | `/api/v1/workspaces/[workspaceId]/...` | API design endpoint catalogue |
| API separation | `/api/auth/`, `/api/v1/public/`, `/api/v1/guest-access/`, `/api/v1/vendors/`, and workspace-scoped routes | Better Auth and API design |
| Module service ownership | Business rules belong to the relevant domain module. Shared `src/server/services/` is reserved for cross-cutting orchestration, not duplicate domain services. | Keeps route handlers thin and avoids duplicate business logic |
| Database provider type | PostgreSQL with Prisma ORM 7 | PRD and system architecture |
| Initial persistence | Better Auth tables plus wedding workspace, membership and workspace-invitation models; Prisma migration created but not applied | `docs/DATABASE_SETUP.md` |
| Authentication persistence | Better Auth Prisma adapter and App Router handler are configured; the sign-in/sign-up UI remains unconnected | Better Auth integration baseline |

## Open decisions

### Workspace count per account

The PRD says one wedding workspace per account in V1. The database design describes a many-to-many User–WeddingWorkspace relationship, which permits a user to belong to multiple workspaces. Preserve the membership relationship in the eventual logical model, but decide before schema implementation whether the V1 one-workspace rule is enforced at the application layer or with a database constraint. No choice is implemented here.

### Admin membership limits and safeguards

The PRD specifies two Admins per wedding, while the database and API documents do not define the exact enforcement and removal rules. Confirm whether the limit is “at most two,” how the second Admin invitation is distinguished, and how the last or required Admin is protected from removal. No authorization rules are implemented here.

### Locale routing and translation library

English and Hindi are required, and all UI copy must use translation keys. The documents do not select locale URLs or a translation library. Message catalog locations are scaffolded, but routing and runtime translation behavior remain undecided.

### Guest photo-upload QR security

The database design explicitly leaves open whether photo uploads use a workspace-scoped upload token or a rate-limited public endpoint. Decide the token lifecycle, abuse controls, and destination before implementing upload or QR behavior.

### API route-tree example

The architecture document shows an abbreviated route tree, while the API design defines workspace-scoped endpoint paths. This scaffold follows the API design's explicit endpoint catalogue; no route handlers are implemented.

### Provider choices

Database hosting, email, object storage, and application hosting remain provider choices. Neon is documented as the suggested simplest hosted PostgreSQL option, but no provider account or connection string has been selected. Email, object storage, and application hosting also remain undecided.

## Module boundaries

Domain modules may add local `components/`, `types/`, `validations/`, `services/`, `data-access/`, and `api/` subfolders when needed. This scaffold does not pre-create every subfolder. Shared primitives remain in `src/components/` and `src/lib/`; domain-specific rules and schemas stay with their module.
