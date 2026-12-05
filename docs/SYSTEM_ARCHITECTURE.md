WEDORA

System Architecture & Technology Stack

Version 0.1  |  Architecture discussion baseline  |  November 2026

Wedora is a public-facing wedding management platform designed primarily for Indian weddings. This document captures the architecture and technology decisions discussed so far. Provider and hosting choices remain subject to a free-tier and terms-of-use verification before implementation.

# 1. Architecture Overview

Wedora will use a Next.js full-stack application organized as a modular monolith. The frontend, REST API, authentication integration, business modules, and database access will live in one codebase and be deployed as one application. Modules will have clear boundaries to avoid business logic becoming scattered across route handlers or UI components.

A modular monolith is the deliberate choice: it provides clean separation of responsibilities and room to scale the codebase without the operational overhead of microservices.

# 2. High-Level Architecture

Users (Admins / Managers / Guests)

|

Web Browser / Mobile Browser

|

Next.js

┌──────────────┴──────────────┐

│                             │

UI: App Router, Components   REST API: Route Handlers

│                             │

└──────────────┬──────────────┘

│

Modular Business Layer

┌──────────────┼──────────────────────────────┐

│ Auth & Users │ Guests / Events / RSVP       │

│ Expenses     │ Tasks / Vendors              │

│ Invitations  │ Gallery / Uploads / Settings │

└──────────────┼──────────────────────────────┘

│

Validation + Authorization + Services

│

Prisma Data Access

│

PostgreSQL

│

External Managed Services

(Email / Object Storage / Rate Limits)

# 3. Architectural Style

## Modular Monolith

Characteristics:

Single repository and application deployment.

Modules are separated by business domain.

REST endpoints expose application operations.

Shared infrastructure is centralized but modules own their business rules.

No microservices, message broker, or separate Express server in V1.

# 4. Technology Stack

| Layer | Technology | Purpose |

| --- | --- | --- |

| Framework / runtime | Next.js (App Router), React, TypeScript | Full-stack web application; UI and server capabilities in one codebase. |

| API style | REST API via Next.js Route Handlers | Clear HTTP contracts, endpoint-level testing, OpenAPI documentation. |

| Database | PostgreSQL | Relational data, constraints, joins, transactions, and tenant isolation. |

| ORM | Prisma | Typed database access, schema definition, migrations, and development tooling. |

| Authentication | Better Auth | Managed library for authentication and session handling; authorization remains application-owned. |

| Styling | Tailwind CSS | Utility-first styling and responsive layouts. |

| UI components | shadcn/ui | Accessible, customizable component foundations. |

| Forms | React Hook Form + Zod | Form state and shared validation schemas. |

| Client/server data | Next.js Server Components + TanStack Query where needed | Use server rendering for suitable reads; Query for client-side caching/mutations. |

| Tables | TanStack Table | Flexible guest, expense, and task data tables. |

| State | Zustand only when justified | Avoid unnecessary global state. |

| Icons | Lucide React | Consistent icon set. |

| Notifications | Sonner | Lightweight UI toast feedback. |

| API documentation | OpenAPI / Swagger | Document and explore REST contracts. |

| Email | Resend (candidate) | Transactional invitations and manual RSVP reminders. |

| File storage | Cloudflare R2 (candidate) | Photo and media storage, subject to free-tier verification. |

| Database hosting | Neon PostgreSQL (candidate) | Managed Postgres provider; verify limits and suitability. |

| Application hosting | Vercel (candidate) | Next.js deployment; verify free-tier and commercial terms. |

| DNS / edge services | Cloudflare (candidate) | DNS/CDN/security features where appropriate. |

| Testing | Vitest + Playwright | Unit/integration tests and browser end-to-end tests. |

| Quality | ESLint + Prettier | Linting and consistent formatting. |

| CI/CD | GitHub Actions | Automated validation on pushes and pull requests. |

| Development workflow | GitHub + Codex | Version control and AI-assisted development with human review. |

# 5. Backend Module Boundaries

| Module | Responsibility |

| --- | --- |

| Auth & Identity | Authentication, session handling, profile, account lifecycle. |

| Workspace | Wedding workspace, membership, roles, invitation acceptance, tenant-level settings. |

| Guests | Guest CRUD, grouping, contact details, import/export, guest-side classification. |

| Events | Wedding functions, schedules, venues, event-specific guest inclusion/exclusion. |

| RSVP | Guest responses, accompanying guest count, RSVP updates through invitation token. |

| Invitations | Email invitations, invitation history, manual reminder workflows, delivery status. |

| Expenses | Budget, expense records, payments, categories, reports. |

| Tasks | Task creation, assignment, deadlines, priority, status. |

| Vendors | Directory, search, profiles, shortlist, booking-status tracking. |

| Public Website | Unlisted wedding website, published wedding information, public-facing APIs. |

| Gallery & Uploads | Albums, photo uploads, moderation, publication state, secure storage. |

| Livestream | YouTube livestream URL management and public embed/fallback. |

| QR Codes | QR destinations for public site, RSVP, and photo-upload flows. |

| Settings | Workspace configuration and feature settings. |

| Activity Log | Audit-like history of important workspace actions without secrets/tokens. |

# 6. Proposed Source Structure

src/
  app/
    (public)/
    (auth)/
    (dashboard)/
    api/
      v1/
        guests/
        events/
        rsvp/
        expenses/
        tasks/
        invitations/
    layout.tsx
  modules/
    auth/
    workspace/
    guests/
    events/
    rsvp/
    invitations/
    expenses/
    tasks/
    vendors/
    public-website/
    gallery/
    livestream/
    qr-codes/
    settings/
    activity-log/
  components/
    ui/
    shared/
  lib/
    db/
    auth/
    api/
    validation/
    security/
    email/
    storage/
    config/
  prisma/
    schema.prisma
    migrations/
  tests/
    unit/
    integration/
    e2e/

# 7. Request Flow

Browser submits a request to a REST endpoint or invokes an appropriate server-side read.

The route handler performs request parsing and schema validation (Zod).

Authentication identifies the logged-in user when required.

Authorization checks workspace membership, role, and resource scope. Public guest flows use limited, token-based permissions.

A module service executes business rules and coordinates the operation.

Prisma performs database reads/writes; transactions are used for operations requiring atomicity.

The API returns a consistent response shape. UI handles success, loading, empty, and error states.

# 8. Security & Privacy Principles

Workspace data must be isolated: every private query and mutation is scoped to the correct wedding workspace.

Authentication and authorization are distinct; a valid session does not imply permission to every resource.

Role permissions are enforced on the server, not only hidden in the UI.

Guest links use high-entropy, revocable tokens; store token hashes where appropriate and never log raw tokens.

Public endpoints return only fields intentionally published for guests.

Unpublished guest photo uploads remain private until approved by an Admin or Manager.

Validate file type, size, and upload permissions; use controlled object-storage access.

Apply rate limiting to sensitive endpoints and abuse-prone public flows.

Use HTTPS, secure cookies, input validation, and avoid exposing secrets in client bundles.

Log meaningful actions while excluding passwords, session secrets, invitation tokens, and other sensitive data.

# 9. Testing Strategy

Unit tests for module-level business rules and validators.

Integration tests for API routes, database operations, permissions, and transactions.

End-to-end tests for critical user journeys such as Admin setup, Manager invite acceptance, guest RSVP, reminders, and photo moderation.

Security-focused tests for cross-workspace access, invalid/revoked tokens, unauthorized mutations, and upload validation.

CI checks on pull requests: lint, type-check, unit/integration tests, and selected E2E tests.

# 10. Deployment & Cost Philosophy

The deployment model will favor managed services and free tiers to keep operational effort and cost low. Candidate providers are Vercel, Neon, Cloudflare, Resend, and Cloudflare R2. These are not yet final guarantees: free-tier quotas, commercial use, storage/egress limits, regional availability, and platform constraints must be checked at implementation time. If a provider's free tier is unsuitable, we will choose a practical alternative.

V1 will not introduce Kubernetes, microservices, Redis, a separate Express server, or paid AI API dependencies. Additional infrastructure will be added only when a real requirement and learning benefit justify it.

# 11. Explicitly Deferred

Microservices or separate backend deployment.

Docker/Kubernetes at the initial stage.

Redis or background-job infrastructure unless needed for a concrete workflow.

GraphQL and Redux.

Automated WhatsApp messaging/API integration.

Payment gateway, vendor marketplace accounts, and vendor payment processing.

Accommodation management or guest travel information.

AI wedding assistant and native mobile application.

# 12. Decision Status

Core architecture choices have been agreed during discussion: Next.js full-stack, modular monolith, REST API, PostgreSQL, Prisma, Better Auth, Tailwind CSS, shadcn/ui, and React Hook Form + Zod. The rest of the technology stack represents assistant recommendations accepted under the user's instruction to decide remaining questions autonomously. Hosting/provider choices remain candidates pending free-tier verification.

Prepared for Wedora architecture planning.
