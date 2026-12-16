WEDORA
API Design Document v1.0

REST API | Next.js Route Handlers | December 2026

This document defines Wedora's V1 REST API blueprint based on the agreed product scope, modular monolith, PostgreSQL, Prisma and Better Auth. Exact request/response schemas will be implemented with Zod and documented using OpenAPI.

# 1. Why this API design

The API is the contract between the browser and the backend. A clear contract means the frontend knows where to send a request, the backend knows what to validate, and tests can verify permissions and business rules.

REST with resource-based URLs and standard HTTP methods.

Base path /api/v1 so future versions can evolve without silently breaking clients.

JSON for normal requests/responses; multipart or signed URLs for uploads.

Thin route handlers call module services. Business rules do not live in React components or route files.

Private endpoints are workspace-scoped and enforce membership/role on the server.

# 2. Authentication and roles

Better Auth manages sign-in, sign-out, sessions and account authentication endpoints under its configured auth route (commonly /api/auth/*). Application APIs use the session to identify the user, then check Membership for the requested workspace.

Admin: full wedding management, member invitations and critical settings.

Manager: operational access to guests, events, expenses, tasks, vendors and gallery moderation; no critical membership/settings control.

Guest: no account; uses a limited personalized invitation token for RSVP.

Public visitor: reads only explicitly published wedding content.

A valid session is not enough: every private request must verify workspace membership, role and resource ownership.

# 3. Request and response conventions

GET reads; POST creates or triggers an action; PATCH partially updates; DELETE removes, archives or revokes.

Use opaque IDs (UUID recommended), ISO 8601 timestamps and UTC storage; display using workspace timezone.

List endpoints accept documented page, limit, filter and sort parameters. Set a maximum page size.

Never accept arbitrary Prisma filters or return Prisma records directly.

Use stable error codes and never expose stack traces, SQL details, tokens, cookies or provider secrets.

## Success response

{ "data": { "id": "resource_id", "name": "Example" } }

## List response

{ "data": [], "meta": { "page": 1, "limit": 20, "total": 125, "totalPages": 7 } }

## Error response

{ "error": { "code": "VALIDATION_ERROR", "message": "Invalid request", "details": [] } }

Common status codes: 200, 201, 202, 204, 400, 401, 403, 404, 409, 422, 429 and 500.

# 4. Endpoint catalogue

## 4.1 Better Auth

| Method | Endpoint | Purpose / access |

| --- | --- | --- |

| GET/POST | /api/auth/* | Better Auth-managed authentication routes; exact routes depend on configuration. |

## 4.2 Workspaces and membership

| Method | Endpoint | Purpose / access |

| --- | --- | --- |

| POST | /api/v1/workspaces | Create workspace and initial Admin membership. |

| GET | /api/v1/workspaces | List workspaces current user belongs to. |

| GET | /api/v1/workspaces/{workspaceId} | Read workspace; member. |

| PATCH | /api/v1/workspaces/{workspaceId} | Update wedding details; Admin. |

| GET | /api/v1/workspaces/{workspaceId}/members | List members; Admin/Manager. |

| POST | /api/v1/workspaces/{workspaceId}/invitations | Invite Admin/Manager; Admin. |

| GET | /api/v1/workspaces/{workspaceId}/invitations | List invitations; Admin. |

| POST | /api/v1/workspaces/{workspaceId}/invitations/{id}/resend | Resend invitation; Admin. |

| DELETE | /api/v1/workspaces/{workspaceId}/invitations/{id} | Revoke invitation; Admin. |

| PATCH | /api/v1/workspaces/{workspaceId}/members/{membershipId} | Update permitted membership role/details; Admin. |

| DELETE | /api/v1/workspaces/{workspaceId}/members/{membershipId} | Remove member with safeguards; Admin. |

The first setup flow creates the signed-in user as the first Admin and sends the partner a seven-day Admin invitation. Admins can invite Managers from the wedding team; invitation links are single-use, hashed at rest, and only the invited email account can accept them. Email delivery failures leave a pending invitation that an Admin can resend. Admin memberships cannot be removed through the current member endpoint; Managers can be removed. Accepting a Manager invite never downgrades an existing Admin membership. Setup currently collects partner names, wedding date, city, venue, and partner email. The invite acceptance endpoint is `POST /api/v1/invitations/accept`.

Invite acceptance requires the invited person to authenticate and accept a time-limited, single-use invitation. Do not allow another account to claim it.

## 4.3 Dashboard

| Method | Endpoint | Purpose / access |

| --- | --- | --- |

| GET | /api/v1/workspaces/{workspaceId}/dashboard | Dashboard aggregates: countdown, guest/RSVP totals, events, budget, tasks and recent activity. |

A single summary endpoint avoids many separate requests just to render the dashboard.

## 4.4 Guests and groups

| Method | Endpoint | Purpose / access |

| --- | --- | --- |

| GET | /api/v1/workspaces/{workspaceId}/guests | List/search/filter guests; pagination. |

| POST | /api/v1/workspaces/{workspaceId}/guests | Create guest; Admin/Manager. |

| GET | /api/v1/workspaces/{workspaceId}/guests/{guestId} | Read guest. |

| PATCH | /api/v1/workspaces/{workspaceId}/guests/{guestId} | Update guest. |

| DELETE | /api/v1/workspaces/{workspaceId}/guests/{guestId} | Archive guest by default. |

| POST | /api/v1/workspaces/{workspaceId}/guests/import | Validated CSV import with row-level results. |

| GET | /api/v1/workspaces/{workspaceId}/guests/export | Authorized CSV export. |

| GET | /api/v1/workspaces/{workspaceId}/guest-groups | List groups. |

| POST | /api/v1/workspaces/{workspaceId}/guest-groups | Create group. |

| PATCH | /api/v1/workspaces/{workspaceId}/guest-groups/{groupId} | Update group. |

| DELETE | /api/v1/workspaces/{workspaceId}/guest-groups/{groupId} | Delete group; guests become ungrouped. |

## 4.5 Events and guest assignments

| Method | Endpoint | Purpose / access |

| --- | --- | --- |

| GET | /api/v1/workspaces/{workspaceId}/events | List events; filter/sort by date. |

| POST | /api/v1/workspaces/{workspaceId}/events | Create event and default-assign existing guests. |

| GET | /api/v1/workspaces/{workspaceId}/events/{eventId} | Read event. |

| PATCH | /api/v1/workspaces/{workspaceId}/events/{eventId} | Update event. |

| DELETE | /api/v1/workspaces/{workspaceId}/events/{eventId} | Delete event and its assignments per FK policy. |

| GET | /api/v1/workspaces/{workspaceId}/events/{eventId}/guests | List assigned guests. |

| PUT | /api/v1/workspaces/{workspaceId}/events/{eventId}/guests/{guestId} | Include guest; idempotent. |

| DELETE | /api/v1/workspaces/{workspaceId}/events/{eventId}/guests/{guestId} | Exclude guest. |

Guest creation also assigns the guest to existing events by default. Event creation assigns all existing guests. Perform each operation transactionally on the server.

## 4.6 RSVP and personalized guest links

| Method | Endpoint | Purpose / access |

| --- | --- | --- |

| GET | /api/v1/guest-access/{token} | Validate token and return minimum invitation details; rate-limited. |

| GET | /api/v1/guest-access/{token}/rsvp | Read guest's overall RSVP. |

| PUT | /api/v1/guest-access/{token}/rsvp | Create/update overall RSVP, additional guest count and message. |

| POST | /api/v1/workspaces/{workspaceId}/guests/{guestId}/tokens | Issue/rotate token; Admin/Manager. |

| DELETE | /api/v1/workspaces/{workspaceId}/guests/{guestId}/tokens/{tokenId} | Revoke token; Admin/Manager. |

Raw token is shown only at issuance, stored as a hash, never logged. Rotation/revocation invalidates the old link. RSVP is wedding-wide, not event-specific.

## 4.7 Email invitations and reminders

| Method | Endpoint | Purpose / access |

| --- | --- | --- |

| POST | /api/v1/workspaces/{workspaceId}/invitations/send | Send selected guest email invitations individually. |

| POST | /api/v1/workspaces/{workspaceId}/rsvp-reminders | Manually send reminders to selected pending guests. |

| GET | /api/v1/workspaces/{workspaceId}/invitation-deliveries | List delivery history and status. |

| GET | /api/v1/workspaces/{workspaceId}/invitation-deliveries/{deliveryId} | Read one delivery result. |

Sending is an action with an external side effect. Validate recipients, prevent accidental duplicate sends, record each result and report partial failures. WhatsApp remains a manually opened prefilled message, not an API send.

## 4.8 Expenses and budget

Implemented at `/weddings/{workspaceId}/budget` with Overview, Expenses, and Tasks tabs. Admins and Managers may update the budget, create/edit/archive expenses, and track payments. Expense money is decimal-backed and currency follows the workspace setting.

| Method | Endpoint | Purpose / access |

| --- | --- | --- |

| GET | /api/v1/workspaces/{workspaceId}/expenses | List/filter expenses. |

| POST | /api/v1/workspaces/{workspaceId}/expenses | Create expense. |

| GET | /api/v1/workspaces/{workspaceId}/expenses/{expenseId} | Read expense. |

| PATCH | /api/v1/workspaces/{workspaceId}/expenses/{expenseId} | Update expense. |

| DELETE | /api/v1/workspaces/{workspaceId}/expenses/{expenseId} | Archive/delete under retention policy. |

| GET | /api/v1/workspaces/{workspaceId}/budget-summary | Budget, estimated/actual totals, remaining amount and category breakdown. |

| GET/PATCH | /api/v1/workspaces/{workspaceId}/budget | Read or update the optional workspace budget limit. |

## 4.9 Tasks

Tasks are implemented for workspace Admins and Managers. Assignees must be members of the same workspace; archiving a member clears task assignments.

| Method | Endpoint | Purpose / access |

| --- | --- | --- |

| GET | /api/v1/workspaces/{workspaceId}/tasks | List/filter by status, assignee, priority and due date. |

| POST | /api/v1/workspaces/{workspaceId}/tasks | Create task and optional workspace-member assignment. |

| GET | /api/v1/workspaces/{workspaceId}/tasks/{taskId} | Read task. |

| PATCH | /api/v1/workspaces/{workspaceId}/tasks/{taskId} | Update task. |

| DELETE | /api/v1/workspaces/{workspaceId}/tasks/{taskId} | Archive/delete task. |

## 4.10 Vendor directory and shortlist

The Vendors workspace is implemented at `/weddings/{workspaceId}/vendors`. Directory profiles are platform records and only published profiles are visible. Couples can also add private vendors directly to their wedding. No directory entries are seeded with fictional businesses.

| Method | Endpoint | Purpose / access |

| --- | --- | --- |

| GET | /api/v1/vendors | Browse/search directory; category, location and budget filters. |

| GET | /api/v1/vendors/{vendorId} | Read vendor profile. |

| GET | /api/v1/workspaces/{workspaceId}/vendors | List wedding shortlist. |

| POST | /api/v1/workspaces/{workspaceId}/vendors | Add vendor to shortlist. |

| PATCH | /api/v1/workspaces/{workspaceId}/vendors/{workspaceVendorId} | Update quoted/final price, notes or booking status. |

| DELETE | /api/v1/workspaces/{workspaceId}/vendors/{workspaceVendorId} | Remove from shortlist. |

Vendor profiles are platform-level. Wedding-specific shortlist and prices live in WorkspaceVendor. Vendor write/moderation endpoints are not public V1 endpoints.

The directory supports `q`, `city`, `category`, `maxPrice`, `currency`, and `page`. Price filtering uses the starting price in the supplied currency. Shortlisting copies the published profile into the wedding’s private record; later edits do not change the directory. A removed directory vendor can be shortlisted again to restore its record.

`POST /api/v1/workspaces/{workspaceId}/vendors/{workspaceVendorId}/expenses` creates a linked expense after checking the vendor belongs to the wedding. Removing a vendor from the shortlist preserves its expenses. The regular expense list includes the linked vendor name.

## 4.11 Public wedding website and announcements

| Method | Endpoint | Purpose / access |

| --- | --- | --- |

| GET | /api/v1/public/weddings/{slug} | Published public wedding information only. |

| GET | /api/v1/public/weddings/{slug}/events | Published event schedule and venue information. |

| GET | /api/v1/public/weddings/{slug}/announcements | Published announcements. |

| GET | /api/v1/workspaces/{workspaceId}/website | Read website configuration; member. |

| PATCH | /api/v1/workspaces/{workspaceId}/website | Update website; role policy. |

| POST | /api/v1/workspaces/{workspaceId}/website/publication | Publish or unpublish the saved draft; Admin only. |

| POST | /api/v1/workspaces/{workspaceId}/announcements | Create announcement in the draft. |

| PATCH | /api/v1/workspaces/{workspaceId}/announcements/{id} | Edit draft announcement. |

| DELETE | /api/v1/workspaces/{workspaceId}/announcements/{id} | Delete draft announcement. |

These routes are implemented. Members may edit the draft. Publishing requires an Admin and stores a snapshot. Unlisted does not mean secure. Public endpoints use an allowlist and never return guest contact details, expenses, members or unpublished content.

## 4.12 Livestream

| Method | Endpoint | Purpose / access |

| --- | --- | --- |

| GET | /api/v1/public/weddings/{slug}/livestream | Visible livestream details only. |

| PATCH | /api/v1/workspaces/{workspaceId}/website | Set or clear the YouTube URL and visibility in the draft. |


## 4.13 Gallery and photo uploads/moderation

| Method | Endpoint | Purpose / access |

| --- | --- | --- |

| GET | /api/v1/public/weddings/{slug}/albums | Published albums/photos only. |

| GET | /api/v1/workspaces/{workspaceId}/albums | List all albums; members. |

| POST | /api/v1/workspaces/{workspaceId}/albums | Create album. |

| PATCH | /api/v1/workspaces/{workspaceId}/albums/{albumId} | Update album. |

| DELETE | /api/v1/workspaces/{workspaceId}/albums/{albumId} | Delete album per media retention policy. |

| POST | /api/v1/workspaces/{workspaceId}/photos/upload-url | Create short-lived signed URL for member upload. |

| POST | /api/v1/public/weddings/{slug}/photo-upload-url | Restricted guest upload URL; rate-limited. |

| POST | /api/v1/workspaces/{workspaceId}/photos/complete | Confirm upload and create pending photo metadata. |

| GET | /api/v1/workspaces/{workspaceId}/photos | List/filter photos and moderation status. |

| PATCH | /api/v1/workspaces/{workspaceId}/photos/{photoId}/moderation | Approve/reject photo; Admin/Manager. |

| DELETE | /api/v1/workspaces/{workspaceId}/photos/{photoId} | Remove photo and schedule object deletion. |

Signed uploads keep large files out of the Next.js request body. Guest uploads remain private until approved. Validate size, content type and file signature where practical.

## 4.14 QR codes

| Method | Endpoint | Purpose / access |

| --- | --- | --- |

| GET | /api/v1/workspaces/{workspaceId}/qr-codes | List QR destinations. |

| POST | /api/v1/workspaces/{workspaceId}/qr-codes | Create/regenerate website, RSVP or upload QR destination. |

| DELETE | /api/v1/workspaces/{workspaceId}/qr-codes/{qrCodeId} | Revoke/deactivate QR destination. |

Generate the QR image from a validated destination. RSVP QR resolves to that guest's tokenized link. QR codes never grant Admin access.

## 4.15 Settings and activity

| Method | Endpoint | Purpose / access |

| --- | --- | --- |

| GET | /api/v1/workspaces/{workspaceId}/settings | Read settings. |

| PATCH | /api/v1/workspaces/{workspaceId}/settings | Update settings; Admin. |

| GET | /api/v1/workspaces/{workspaceId}/activity | Paginated activity history; members. |

Activity is implemented with optional `q` and `cursor` query parameters. Responses contain up to 50 entries and a `nextCursor`. Records exclude request bodies and secrets.

# 5. Important reliability and security rules

Verify workspace membership before any private operation, then verify the target child record belongs to that workspace. Never trust workspaceId from a body alone.

Use database transactions for creating a guest plus event assignments, creating an event plus guest assignments, accepting membership invites and rotating tokens.

Make safe retries idempotent where possible. For email sending, use duplicate-send protection or an idempotency key and record per-recipient outcomes.

Rate-limit guest token validation/RSVP, public uploads, authentication-related endpoints and email sends.

Use signed upload URLs with short expiry; never log signed URLs or raw tokens.

Record important changes in ActivityLog while excluding passwords, session cookies, tokens and secrets.

Use Decimal/Numeric for financial values; never floating-point amounts.

Return generic not-found responses when revealing resource existence could leak another workspace's data.

# 6. Route and module organization

src/
  app/api/
    auth/[...all]/route.ts
    v1/
      workspaces/
      public/
      guest-access/
      vendors/
  modules/
    workspaces/ guests/ events/ rsvp/ invitations/
    expenses/ tasks/ vendors/ website/ gallery/
    livestream/ qr-codes/ settings/ activity/
  lib/
    api/ auth/ validation/ db/ security/

Keep route handlers thin: parse input, authenticate, authorize, call a module service and format the response. Put business rules in module services.

# 7. Documentation and testing

Define request/response contracts with Zod and maintain OpenAPI documentation.

Test success, invalid input, unauthenticated access, wrong roles and cross-workspace access.

Test token expiry/revocation, duplicate sends, upload validation and public-data filtering.

Use PostgreSQL integration tests for constraints/transactions and Playwright for critical journeys.

# 8. Explicitly out of scope for V1

Event-level RSVP, automated WhatsApp API, payments/vendor payments, vendor self-service portal, accommodation/travel management, GraphQL, public developer API keys and microservice APIs.

# 9. Implementation note

This is the API design baseline, not a requirement to implement every endpoint at once. Build in product phases. Before implementing a module, finalize its exact Zod schemas, role matrix, status codes and OpenAPI contract. Confirm Better Auth's configured route and provider behavior against the installed version. Never expose internal Prisma models directly.

End of Wedora API Design v1.0
