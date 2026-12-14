# Wedora Project Progress and Handoff

**Last updated:** 2026-12-14
**Purpose:** Durable handoff for a new AI tool, chat, or developer session.

Do not rely on the previous chat for project context. Start with this file and the linked source documents. No credentials or API keys belong in this file or in the repository.

## Current status

Wedora has a product and architecture planning baseline, a Next.js application, and a separate set of visual designs in Google Stitch. Public/demo pages, Better Auth account flows, and the initial wedding setup/invitation slice are implemented. The Neon database is connected and its current Prisma migrations are applied. Broader wedding-management features remain pending.

| Area | Status |
| --- | --- |
| Product requirements | Written in `docs/PRD.md`; marked finalized. |
| Architecture and API/database blueprints | Written; implementation decisions remain open as noted below. |
| Repository | Next.js App Router + TypeScript scaffold. |
| Public product page | Implemented at `/`; directs visitors to demo and account screens. |
| Demo dashboard | Implemented at `/demo` with synthetic sample wedding data; no sign-in or persistence. |
| Sign-up, sign-in, password reset | Better Auth forms are implemented at `/sign-up`, `/sign-in`, `/forgot-password`, and `/reset-password`. |
| Prisma schema and migrations | Prisma ORM 7 schema includes Better Auth plus workspaces, memberships, and invitations. Neon is connected; migrations through `202612130001_workspace_location` were confirmed applied on 2026-12-13. |
| Authentication | Better Auth is configured with the Prisma adapter and mounted at `/api/auth/[...all]`. Password-reset email uses Resend; delivery requires its key and verified sender configuration. |
| Wedding setup and membership | Sign-in resolves memberships: existing single-workspace users go directly to the wedding; users with multiple workspaces choose one; users with none enter setup. Admins can edit wedding names/date/location, invite Managers, and remove Managers. Admin memberships are protected from removal in the UI and API. |
| Screen typography | Application screens use a 14px minimum for previously undersized UI text; larger headings and layout dimensions keep their existing scale. |
| Public page follow-up | Contact email configured; homepage wedding photo and a scroll-triggered, accessible top button added. Route-by-route UI review is complete at desktop and phone widths; the demo header was tightened for mobile. |
| Google Stitch | Private project and 18 screens are available through the configured Stitch MCP API key. Designs are not wired into the application. |
| Tests | Vitest and targeted auth/workspace API tests are present. Latest validation: lint and typecheck pass; all 83 tests pass. |

## Product summary

Wedora is a mobile-first wedding planning and management platform for Indian couples, their families, and guests. A wedding workspace is intended to bring together guest lists, multiple events, invitations and RSVPs, budget and expenses, tasks, vendors, a public wedding website, photo albums and moderation, livestream links, and QR-code access. Guests should be able to use public or personalized links without creating an account.

The intended architecture is a modular monolith using Next.js route handlers for a workspace-scoped REST API, PostgreSQL with Prisma, and Better Auth. The PRD and supporting designs are planning documents, not evidence that these features exist in code.

## Repository and implementation state

- Framework versions currently declared in `package.json`: Next.js 16.5.0, React 19.3.1, and TypeScript 5.x. Tailwind CSS is present; the README lists PostgreSQL/Prisma, Better Auth, Zod, React Hook Form, and shadcn/ui as planned.
- `src/app/page.tsx` renders the public product page; `src/app/demo/page.tsx` renders a sample dashboard. Auth screens are under `src/app/(auth)/`.
- All screen CSS modules received a typography pass to raise previously tiny text to at least 14px while preserving larger type sizes.
- Public and account routes were visually reviewed at desktop and 390px mobile widths. The `/weddings` and `/weddings/new` screens redirect signed-out users to sign-in; invitation acceptance displays its inactive-link guidance when no valid token is supplied.
- Invitation acceptance tests were updated to match the route’s current membership create/promotion behavior; added coverage for promoting an existing Manager to Admin.
- `src/lib/auth.ts` and `src/lib/prisma.ts` configure Better Auth persistence and the server-only Prisma client.
- `prisma/schema.prisma` contains auth and initial workspace models; migrations `202612110001_init` and `202612130001_workspace_location` have been applied to Neon.
- `src/app/api/` includes Better Auth routes and the initial workspace/invitation API slice; other product APIs remain planned.
- English and Hindi message catalog paths exist, but locale routing and runtime translation behavior are undecided.
- `.env.example` documents PostgreSQL, auth-secret, Resend email, and storage variables. Secrets stay in the ignored `.env` file and must not be recorded here.
- After the workspace bug fix, `npm run typecheck`, `npm run lint`, and `npm run build` passed. Prisma confirmed the database schema is up to date. The build needed to run outside the sandbox because Windows denied Turbopack's temporary Prisma junction creation.

### Existing working-tree changes to preserve

Before this handoff file was created, `git status` showed `README.md` modified and 18 HTML files under `stitch_wedora_wedding_saas_design_brief/` marked deleted. These changes were already present; their intent has not been confirmed. Do not reset, restore, or otherwise discard them without checking with the project owner. The current README says the repository contains the scaffold only and no longer references those exports.

## Google Stitch design project

The authenticated Stitch project found during this handoff is **Wedora Wedding SaaS Design Brief** (private; account role: owner).

- **Project ID:** `5433960926121827790`
- **Stitch URL:** <https://stitch.withgoogle.com/>
- **MCP endpoint:** `https://stitch.googleapis.com/mcp`
- **Authentication header:** `X-Goog-Api-Key` (the key is stored in the user’s Codex configuration; never copy it into this file, chat, source code, or version control).
- **Verification:** A read-only MCP initialize and project-list request using the configured key returned HTTP 200. Browser sign-in by itself is separate from MCP authentication.

The project contains these 18 screens. IDs below are the screen suffixes; combine one with `projects/5433960926121827790/screens/` when an API requires the full resource name.

| Stitch screen | Screen ID |
| --- | --- |
| Admin Dashboard (Desktop) | `node_13198003272017606052` |
| Admin Dashboard (Mobile) | `node_11529322953568044558` |
| Public Wedding Website | `node_10880324653319202415` |
| Guest RSVP (Mobile) | `node_14845899907621782987` |
| Guest Management | `node_3063652950374057481` |
| Event Management | `node_17503607491133246238` |
| Expenses & Tasks | `node_17503607491133247359` |
| Invitations | `node_14733805432355701970` |
| Wedding Website Builder | `node_8333608924710641721` |
| Gallery & Moderation | `node_4467069244520359270` |
| Login | `node_17644731489496558045` |
| Sign Up & Verification | `node_6039247806709098642` |
| Wedding Workspace Onboarding | `node_17542652058462669696` |
| Vendors & Shortlist | `node_14369376826611560665` |
| QR Codes | `node_3843611064946113062` |
| Activity History | `node_10630275769724166177` |
| Settings & Members | `node_14620883840585891706` |
| Guest Photo Upload (Mobile) | `node_17910931225458348979` |

When asked to work on a design, first list accessible Stitch projects and match by title. If more than one project or screen could match, ask the user which one before editing. The design project is separate from the source code; a Stitch screen should not be described as implemented until the corresponding app behavior exists in the repository.

## Planning documents

- `docs/PRD.md` — V1 requirements, roles, workflows, and product scope.
- `docs/SYSTEM_ARCHITECTURE.md` — modular-monolith boundaries, proposed stack, and candidate providers.
- `docs/DATABASE_DESIGN.md` — logical entities and relationships; no Prisma schema has been implemented.
- `docs/API_DESIGN.md` — REST endpoint catalogue and request/response conventions; no endpoints have been implemented.
- `docs/ARCHITECTURE_DECISIONS.md` — confirmed scaffold choices and unresolved product/architecture decisions.

## Open decisions before implementation

Resolve these in `docs/ARCHITECTURE_DECISIONS.md` before the relevant implementation work:

1. Whether V1 enforces one wedding workspace per account, as the PRD says, despite the many-to-many membership model in the database design.
2. How the two-Admin limit is enforced, how the second Admin is invited, and how the last/required Admin is protected.
3. Locale URL strategy and translation library for English and Hindi.
4. Guest photo-upload QR token lifecycle, authorization, rate limits, and abuse controls.
5. Database, email, object-storage, and hosting providers; listed options are candidates only and need current terms/limits review.

## Suggested next work

1. Verify password-reset and invitation delivery with the configured Resend account and verified sender.
2. Decide and implement the V1 one-workspace-per-account policy and remaining Admin membership safeguards.
3. Build the private admin dashboard and workspace features against the corresponding Stitch designs.
4. Continue with guests/events/RSVP, expenses/tasks, vendors, guest website, gallery/uploads, QR codes, and activity history.
5. Reconcile the public page and demo with Stitch where appropriate; they are not currently claimed to match those designs.

## Instructions for the next coding session

- Read this file, `AGENTS.md`, and the relevant planning document before changing code.
- This repo uses a Next.js version with breaking changes. Before writing Next.js code, read the relevant guide under `node_modules/next/dist/docs/` as required by `AGENTS.md`.
- Check `git status` before edits and preserve the pre-existing README change and deleted Stitch HTML exports unless the owner directs otherwise.
- Keep business rules in domain modules and API handlers thin, consistent with the architecture documents.
- Never commit secrets. The Stitch key is configured outside the repository; if another tool/session needs Stitch, configure that tool’s MCP authentication securely.
