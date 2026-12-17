# Wedora Project Progress and Handoff

**Last updated:** 2026-12-17
**Purpose:** Durable handoff for a new AI tool, chat, or developer session.

## Production review — 2026-12-17

Reviewed account, workspace, invitation, planning and gallery flows. Added email verification and verified-session checks, canonical invitation links, private password reset responses, shared database rate limits, validation tests, browser tests and CI. Applied all migrations to a disposable PostgreSQL 17 instance and verified authenticated planning and membership isolation. Apply migration `202612170001_auth_rate_limits` before deploying. See [Production readiness](PRODUCTION_READINESS.md) for staging checks and release requirements. Real email delivery and deployed configuration still require staging verification.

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
| Prisma schema and migrations | Prisma ORM 7 schema includes Better Auth, workspaces, memberships, guests, events, invitations, expenses, tasks, and RSVP records. Migrations through `202612160001_budget_tasks` are applied to the connected Neon database. |
| Authentication | Better Auth is configured with the Prisma adapter and mounted at `/api/auth/[...all]`. Password-reset email uses Resend; delivery requires its key and verified sender configuration. |
| Wedding setup and membership | Sign-in resolves memberships: existing single-workspace users go directly to the wedding; users with multiple workspaces choose one; users with none enter setup. Admins can edit wedding names/date/location, invite Managers, and remove Managers. Admin memberships are protected from removal in the UI and API. |
| Wedding overview dashboard | Implemented at `/weddings/[workspaceId]` with a compact responsive sidebar, editorial wedding hero/countdown, live team list, and settings. Guests, Events, Invitations, Budget & Tasks, and Vendors are available; Wedding Website, Gallery, and Activity remain future work. |
| Invitation loading and errors | Invitation, wedding selection, setup, and workspace route fallbacks use branded contextual loading UI. Invitation and wedding routes have retryable error boundaries; invalid or expired invitations retain their direct guidance. |
| Screen typography and contrast | App-wide pass sets ordinary 14px/rem copy to 15px, raises smaller visible labels to at least 14px, and darkens low-contrast muted text while preserving the warm palette. Responsive styles remain in place. |
| Visual system refresh | A compact pass now applies the existing Stitch dashboard palette (sage and warm neutral surfaces with blush accents) to the public homepage, demo, auth/setup/invitation flows, workspace dashboard and controls, workspace chooser, shared loading/error states, and legal/contact pages. Public section headings, card spacing, and dashboard surfaces are reduced and normalized. Public copy now distinguishes the available private guest list from future guest links and RSVP responses. Public mobile hero, demo mobile header, and section 02 desktop layout were reviewed in-browser; narrow demo header overflow was fixed. Full route-by-route desktop/mobile review remains. |
| Public page follow-up | Contact email configured; homepage wedding photo and a scroll-triggered, accessible top button added. Route-by-route UI review is complete at desktop and phone widths; the demo header was tightened for mobile. |
| Google Stitch | Private project and 18 screens are available through the configured Stitch MCP API key. Designs are not wired into the application. |
| Tests | Vitest includes guest, invitation delivery, RSVP, auth and workspace route coverage. Latest prior validation: production build, lint, and typecheck pass; all 120 tests pass. Budget & Tasks implementation was checked with typecheck/build; no real emails were sent. |

## Product summary

Wedora is a mobile-first wedding planning and management platform for Indian couples, their families, and guests. A wedding workspace is intended to bring together guest lists, multiple events, invitations and RSVPs, budget and expenses, tasks, vendors, a public wedding website, photo albums and moderation, livestream links, and QR-code access. Guests should be able to use public or personalized links without creating an account.

The intended architecture is a modular monolith using Next.js route handlers for a workspace-scoped REST API, PostgreSQL with Prisma, and Better Auth. The PRD and supporting designs are planning documents, not evidence that these features exist in code.

## Repository and implementation state

- Framework versions currently declared in `package.json`: Next.js 16.5.0, React 19.3.1, and TypeScript 5.x. Tailwind CSS is present; the README lists PostgreSQL/Prisma, Better Auth, Zod, React Hook Form, and shadcn/ui as planned.
- `src/app/page.tsx` renders the public product page; `src/app/demo/page.tsx` renders a sample dashboard. Auth screens are under `src/app/(auth)/`.
- All screen CSS modules received a typography pass to raise previously tiny text to at least 14px while preserving larger type sizes.
- Public and account routes were visually reviewed at desktop and 390px mobile widths. The `/weddings` and `/weddings/new` screens redirect signed-out users to sign-in; invitation acceptance displays its inactive-link guidance when no valid token is supplied.
- Invitation acceptance uses one clear sequence: verify the link, authenticate with the invited email, accept the role, then open the wedding. Async route states now explain what Wedora is checking and include a progress treatment; database/render failures offer retry and a safe return path.
- Invitation acceptance tests were updated to match the route’s current membership create/promotion behavior; added coverage for promoting an existing Manager to Admin.
- The private workspace route now provides the Admin Dashboard desktop/mobile shell pattern: responsive navigation, wedding overview, date countdown, honest not-started states, team information, and workspace settings. Existing details editing, manager invites/resend, member removal protections, and sign-out are retained.
- The overview was refined to remove empty metric cards and repeated “coming soon” items; it now prioritizes couple/date/location, the next planning milestones, and the real wedding team.
- The current Prisma schema includes Guest, GuestGroup, RSVP, guest invitation tokens, invitation delivery history, Event/GuestEvent assignments, Expense, and Task. Activity remains unimplemented. Do not seed or display demo counts in a private workspace.
- `src/lib/auth.ts` and `src/lib/prisma.ts` configure Better Auth persistence and the server-only Prisma client.
- `prisma/schema.prisma` contains auth, workspace, guest, event, RSVP, invitation, expense, and task models. Migrations through `202612160001_budget_tasks` are applied to the connected database.
- `src/app/api/` includes Better Auth routes, workspace/member invitations, guest/group CRUD, event and guest-assignment CRUD, guest invitation sending/history, token-scoped public RSVP APIs, budget summary/configuration, expense CRUD, and task CRUD.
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
- `docs/DATABASE_DESIGN.md` — logical entities and relationships; guest/group/RSVP and invitation delivery models are implemented, while most other modules remain design-only.
- `docs/API_DESIGN.md` — REST endpoint catalogue and request/response conventions; workspace, guest, and RSVP portions are implemented, while most other endpoints remain planned.
- `docs/ARCHITECTURE_DECISIONS.md` — confirmed scaffold choices and unresolved product/architecture decisions.

## Open decisions before implementation

Resolve these in `docs/ARCHITECTURE_DECISIONS.md` before the relevant implementation work:

1. Whether V1 enforces one wedding workspace per account, as the PRD says, despite the many-to-many membership model in the database design.
2. How the two-Admin limit is enforced, how the second Admin is invited, and how the last/required Admin is protected.
3. Locale URL strategy and translation library for English and Hindi.
4. Guest photo-upload QR token lifecycle, authorization, rate limits, and abuse controls.
5. Database, email, object-storage, and hosting providers; listed options are candidates only and need current terms/limits review.

## Suggested next work

1. Build dedicated QR code management.
2. Continue route-by-route mobile/desktop review and refine the dashboard against current Stitch screens.

## Guest directory implementation (2026-12-15)

- Implemented the signed-in, membership-scoped Guest directory at `/weddings/[workspaceId]/guests`, linked from the workspace sidebar on desktop and mobile.
- Added persistent guest groups, guest records, and one overall RSVP record per guest. Guests can be added with optional contact details, edited, and archived. Contact details are not required for adding a guest.
- The directory has real guest/party/RSVP counts, search, group/side/RSVP filters, CSV export of the currently filtered rows, and CSV import with supported headers (`Name`/`Full name`, `Email`, `Phone`, `Group`, `Side`, `Party size`). Invalid or blank rows are skipped with a count; imports are created row by row, so a network failure can leave earlier rows imported.
- Empty, loading, retryable error, no-filter-results, saving, and success feedback states are present. Event assignments remain unavailable until Events is built; no dummy guest records were seeded.
- Browser-level CRUD could not be exercised in this session because the test browser has a separate signed-out session; the guest APIs are covered with mocked route tests, and the dynamic page route was verified in the production build.
- Added migration `prisma/migrations/202612150001_guest_management/migration.sql`, regenerated the local Prisma client, and successfully applied the migration to the configured database with `npm run db:deploy`.
- Still needed: archived guest recovery, group rename/delete, bulk CSV rollback/deduplication, and event assignments. Consider updating dashboard summaries to query the guest data.

## Guest email invitations and RSVP links (2026-12-15)

- Added an Invitations workspace page at `/weddings/[workspaceId]/invitations` with delivery history, search/status filters, latest 200 attempt indicators, and resend actions. Guest selection and initial sending are available from the Guest directory; selections are capped at 25 per batch and require email addresses.
- Each send creates a cryptographically random personal token; only its SHA-256 hash is stored. Re-sending revokes prior links and creates a new token. Links expire at least 90 days after sending and, when later, 90 days after the wedding date. Emails include names, date/location, and a secure RSVP URL; HTML content escapes guest-controlled fields.
- Delivery history records sent/failed outcomes and provider message IDs. Batch failures are reported per guest. Email provider secrets are not returned to clients or stored in delivery records. No real invitation email was sent during implementation/testing.
- Added public `/guest-invitation/[token]` response page and token-scoped read/update APIs. Guests can accept/decline, set accompanying guest count within their invited party size, add a short note, and update their response later. Invalid, expired, revoked, or archived-guest links are unavailable; token reads are not cached.
- Added migration `prisma/migrations/202612150002_guest_invitations/migration.sql`; the configured database migration was applied successfully. The migration enforces at most one unrevoked token per guest with a partial unique index.
- Production requires `APP_URL` to be set to the secure public Wedora origin so sent links cannot inherit an untrusted request host. Development may use the local request origin. Existing Gmail/Resend provider configuration is consumed by `src/lib/email.ts`.
- New route/helper tests cover token hashing, workspace authorization, recipient validation, per-recipient provider failures, private response data, RSVP limits, and updates. Full current validation: 120 tests, typecheck, lint, and production build all pass.

## Budget & Tasks (2026-12-16)

- Added `/weddings/[workspaceId]/budget` with Overview, Expenses, and Tasks tabs, matching the compact sage/warm-neutral workspace styling and responsive shell.
- Budget overview shows the workspace currency, optional budget limit, estimated and actual totals, paid and unpaid amounts, budget remaining, category spending, and task completion/overdue summaries. The existing overview planning links now open Guests, Events, or Budget & Tasks directly.
- The wedding overview now includes live actual/paid budget totals, the budget target, unpaid amount, open/overdue/completed task counts, and links to the full planning section.
- Expenses support create, edit, archive, search, category/payment filters, estimates, actual cost, paid amount, payment date, notes, and pending/partial/paid status. Partial payments are checked against the actual amount; archived expenses no longer count toward totals.
- Tasks support create, edit, complete/reopen, archive, Admin/Manager assignment, due dates, priority, status, search, status and assignee filters, and wedding-timezone overdue indicators. Removing a member leaves assigned tasks unassigned.
- Added decimal-backed `budgetLimit`, `Expense`, and `Task` schema and migration `202612160001_budget_tasks`. API handlers verify membership and ensure task assignees belong to the same wedding. Expense and task removal is archival.
- Applied migration `202612160001_budget_tasks` to the connected database. It only adds a nullable budget target, enums, new expense/task tables, indexes, checks, and foreign keys; no existing wedding records were deleted or rewritten.
- Validation: Prisma schema validation, typecheck, lint, and production build passed. Automated test cases have not been added or run for this feature.

## Vendors (2026-12-16)

- Added the responsive `/weddings/[workspaceId]/vendors` workspace with a private shortlist and a searchable, paginated directory. Shortlists support manual entries, favourites, booking status, quotes, final prices, notes, contact and portfolio links.
- Published directory profiles can be copied to a wedding’s shortlist. Directory records are maintained by trusted operators in the database; no fictional profiles are seeded. An empty directory is expected until legitimate profiles are published. Use Prisma Studio or a reviewed administrative import to create `Vendor` records and set `published` when ready.
- Admins and Managers can record an expense from a shortlisted vendor. Linked expenses appear in Budget & Tasks and remain intact when a vendor is removed from the shortlist. Private quotes and notes stay scoped to the wedding.
- Added `Vendor`, `WorkspaceVendor`, and the optional expense link in migration `202612160002_vendors`. Workspace access and vendor ownership are checked by the APIs.
- Prisma migration status and deploy both report the connected database is up to date. Prisma validation, typecheck, lint, and production build passed. Automated tests were not added or run for this feature.

## Wedding Website (2026-12-16)

- Added the responsive website editor at `/weddings/[workspaceId]/website`, linked from the sidebar. Members can edit the welcome message, choose events, opt into venue details, add public contact information, manage announcements, and configure an optional YouTube livestream.
- Members can preview the saved draft privately. Admins can publish or unpublish. Publishing creates a snapshot, so later draft changes require another publish before guests see them.
- The guest page uses an unlisted random link at `/wedding/[slug]`. Anyone with the link can view published content. Search indexing is discouraged, and private guest, member and financial data are excluded.
- The public page includes wedding-timezone schedule dates, map links, countdown, announcements and an opt-in YouTube player. Gallery links appear when albums are published.
- Added and applied migration `202612160003_wedding_website`. The migration adds website, selected-event and announcement records without deleting existing data.
- Validation passed with 123 automated tests, typecheck, lint and production build. New unit tests cover public field selection, YouTube URL validation and malformed slugs. Signed-in browser publishing was not verified in this session.

## Gallery and moderation (2026-12-16)

- Added the responsive Gallery section in the desktop and mobile sidebar at `/weddings/[workspaceId]/gallery`. Members can create, edit, publish and delete empty albums, associate events, upload photos, move photos between albums, approve, reject and delete photos.
- Guest uploads are opt-in. The public gallery at `/gallery/[slug]` requires a published wedding website and displays only approved photos in published albums. Guest submissions stay private until reviewed. The public gallery link appears on the wedding website when an album is published.
- JPEG, PNG and WebP uploads are limited to 5 MB and 25 megapixels. Images are resized and re-encoded as JPEG, removing original metadata. Each wedding is limited to 300 stored photos and 20 guest submissions per hour.
- This first version stores processed image bytes in PostgreSQL. Monitor database storage and transfer costs before using it for large galleries. Dedicated QR codes and external object storage remain future work.
- Applied additive migration `202612160004_gallery`. Prisma generation, 125 automated tests, typecheck, lint and production build passed. Signed-in browser moderation and real guest uploads were not verified.

### Gallery browsing update

- New team and guest uploads go directly into the selected album. Guest uploads remain opt-in and are visible only when their album and website are published.
- Existing pending guest photos with an assigned album were changed to published by migration `202612160005_direct_gallery_uploads`. Previously rejected photos remain hidden.
- Gallery browsing is grouped by album with responsive square thumbnails and a full-screen viewer supporting previous/next, arrow keys and Escape. Thumbnail requests return smaller images.
- Images are stored as processed JPEG bytes in the PostgreSQL `GalleryPhoto.image` column on the configured Neon database. Original files and metadata are not retained. External object storage has not been configured.

## Activity History (2026-12-16)

- Added the member-only Activity page and sidebar links. Search actions or team members, browse changes grouped by wedding-local date, and load older records.
- Successful workspace mutations record a fixed action, actor, timestamp and optional record ID. Guest RSVP changes and guest photo uploads are recorded within their write transactions. Request bodies, tokens and private field values are excluded.
- Workspace mutation logging is best effort after the operation succeeds. A logging failure is reported server-side and does not undo the operation. History begins with this release and does not reconstruct earlier changes.
- Applied migration `202612160006_activity` to the configured database after retrying a dropped connection.

## Mobile navigation and gallery fixes (2026-12-17)

- Public and workspace mobile menus close after selecting a link, clicking outside, or pressing Escape.
- Gallery album filters wrap without a horizontal scrollbar. The full-screen viewer limits caption size, clears the old image while loading, and offers retry on failure.
- Guest and invitation tables become labeled cards on narrow screens. Workspace overview content reflows on small phones.
- Regression tests cover menu dismissal and gallery navigation, loading and retry. The public mobile sign-in link was checked in the browser. Signed-in mobile visual checks still require a workspace session.

## Instructions for the next coding session

- Read this file, `AGENTS.md`, and the relevant planning document before changing code.
- This repo uses a Next.js version with breaking changes. Before writing Next.js code, read the relevant guide under `node_modules/next/dist/docs/` as required by `AGENTS.md`.
- Check `git status` before edits and preserve the pre-existing README change and deleted Stitch HTML exports unless the owner directs otherwise.
- Keep business rules in domain modules and API handlers thin, consistent with the architecture documents.
- Async flows need a complete, polished state set: idle, pending, success, and actionable error. Never ship bare “Loading…” copy, unexplained dots, blank screens, or an indefinite disabled action. Use a branded context-aware skeleton/loading state that names what is being checked, accessible live status, and reduced-motion support; do not show a percent unless progress is measurable.
- Add retry or a clear safe next step for recoverable network/database failures. Keep user-entered data where possible, avoid redirecting into setup when the membership lookup failed, and distinguish expired/invalid links from temporary service errors.
- Review the full path across mobile and desktop, including signed-out, signed-in, wrong-email, expired-link, slow-network, API-failure, retry, and success states. Keep this progress file current with UX rules and completed/pending flow states.
- Never commit secrets. The Stitch key is configured outside the repository; if another tool/session needs Stitch, configure that tool’s MCP authentication securely.
