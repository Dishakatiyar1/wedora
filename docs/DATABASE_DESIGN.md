WEDORA
Database Design Document v1.0

PostgreSQL + Prisma | December 2026

This document defines the logical V1 database design for Wedora. It records the entities, relationships, constraints and reasoning. Implemented Prisma models and migrations are reflected as they are built.

# 1. Design principles

Every wedding is a separate tenant. Private business records must be scoped to its WeddingWorkspace.

Separate identity from access: User is an account; Membership defines that user's role in a wedding.

Use join tables for many-to-many relationships.

Enforce integrity with foreign keys, unique constraints, validation and transactions.

Store photo files in object storage; store their metadata and storage keys in PostgreSQL.

Keep V1 simple. Add infrastructure and complexity only when a real requirement justifies it.

# 2. Entity catalogue

## Identity, workspace and access

| Entity | Responsibility |

| --- | --- |

| User | Account identity/profile. Better Auth manages its authentication-related fields and tables. |

| WeddingWorkspace | Root container: couple names, wedding date, timezone, currency, locale, public slug and lifecycle state. |

| Membership | Connects User to WeddingWorkspace with Admin or Manager role. Unique per user/workspace. |

| WorkspaceInvitation | Invites a person to join. Stores email, intended role, delivery status, token hash, expiry, inviter, accepted/revoked timestamps. |

## Guests, events and RSVP

| Entity | Responsibility |

| --- | --- |

| GuestGroup | Optional family/friend grouping, e.g. Sharma Family. |

| Guest | One primary invitee with optional contact details, side, group, notes and archive state. |

| Event | Wedding function with title, description, start/end time, venue and instructions. |

| GuestEvent | Join table linking guests and events; supports event-specific inclusion/exclusion. |

| RSVP | One overall response per primary guest: Pending/Accepted/Declined, additional guest count, message and response time. |

| GuestInvitationToken | Personalized guest link. Store only token hash, expiry, revocation and usage metadata. |

## Invitations and communication

| Entity | Responsibility |

| --- | --- |

| InvitationDelivery | Each email invitation/reminder attempt, provider message ID, status, failure detail and timestamps. |

## Wedding operations

| Entity | Responsibility |

| --- | --- |

| Expense | Workspace expense with category, estimated/actual/paid amount, payment status, date, notes and archive state. |

| Task | Workspace task with priority, status, due date, creator and optional assigned Membership. |

## Vendor discovery

| Entity | Responsibility |

| --- | --- |

| Vendor | Platform-level directory profile, not owned by one wedding. Category, city, business details, portfolio, contact information, starting price, currency and publication state. |

| WorkspaceVendor | Private shortlist record. Stores a snapshot of a directory profile or a manually entered vendor, booking status, favourite flag, quoted/final price and notes. |

## Public website, media and content

| Entity | Responsibility |

| --- | --- |

| WeddingWebsite | Implemented website draft, unique unlisted slug, publication timestamp and published content snapshot. Selected events use WebsiteEvent. |

| WebsiteAnnouncement | Implemented draft announcement with content and visibility. |

| Livestream | YouTube URL and visibility are stored on WeddingWebsite. |

| GalleryAlbum | Implemented workspace album, optional event association, description and publication state. |

| GalleryPhoto | Implemented processed image bytes, optional album, caption, guest-upload flag and moderation status. |

| GallerySettings | Implemented workspace guest-upload opt-in. |

| ActivityLog | Implemented workspace action, actor snapshot, optional record reference and timestamp. |

| QRCode | Logical destination for website, RSVP or photo upload. QR image can be generated on demand. |

## Governance and configuration

| Entity | Responsibility |

| --- | --- |

| WorkspaceSettings | Workspace preferences such as language, upload/moderation and notification settings. |

| ActivityLog | Important actions with actor, action, target, timestamp and safe metadata. Never store secrets. |

# 3. Relationships

User ↔ WeddingWorkspace: many-to-many through Membership. One person can have different roles in different weddings.

WeddingWorkspace → Guests, Events, Expenses, Tasks: one-to-many. Each record belongs to one workspace.

WeddingWorkspace has an optional decimal budget limit and currency. Expenses use decimal values in that workspace currency; they are archived rather than deleted. A task's optional assignee references a Membership in the same workspace and becomes unassigned if that membership is removed.

GuestGroup → Guest: one-to-many; group is optional for each guest.

Guest ↔ Event: many-to-many through GuestEvent. A guest can attend multiple functions; a function has multiple guests.

Guest → RSVP: one-to-zero-or-one. RSVP is overall, not per event, matching the agreed product requirement.

Guest → GuestInvitationToken: one-to-many over time for rotation/revocation history; at most one active token per guest.

WeddingWorkspace ↔ Vendor: many-to-many through WorkspaceVendor. Directory profiles are reusable; quotes and booking state are wedding-specific.

WorkspaceVendor may also have no directory reference for a vendor entered privately. Expenses can reference a WorkspaceVendor; archiving a shortlist entry preserves its linked expenses. Directory records are curated and published manually through trusted database administration, never through workspace writes.

GalleryAlbum → Photo: one-to-many. Photo can optionally link to an event.

Membership → Task: a task can be assigned to a workspace membership, not an arbitrary user.

# 4. Why these decisions

User and Membership are separate because a role belongs to a wedding, not globally to a person.

GuestGroup is optional because not every guest belongs to a family/group. Email and phone are not unique because families may share contact details.

GuestEvent is a join table because one guest can attend many events. A single eventId column on Guest would be incorrect.

Additional guests are stored as a count on RSVP. Plus-ones do not become separate managed guests unless they need independent invitations/RSVPs.

Invitation tokens are separate records so old links can be revoked and new ones issued. Only hashes are stored.

Vendor and WorkspaceVendor are separate because vendor directory details are shared, while each wedding's shortlist and quoted price are private.

Photos are stored in object storage, not as binary data in PostgreSQL. The database stores metadata and storage keys.

QR codes represent destinations; generate their images on demand instead of storing image blobs.

# 5. Important constraints and indexes

Membership: unique(workspaceId, userId). GuestEvent: unique(guestId, eventId). RSVP: unique(guestId). WorkspaceVendor: unique(workspaceId, vendorId).

Every private query/mutation must verify workspace ownership and role on the server. A workspaceId field alone does not enforce authorization.

Guest contact fields are optional and must not be globally unique.

Store money as PostgreSQL Decimal/Numeric, never floating point. Store workspace currency, initially INR.

Expense payment state must match amounts: pending has zero paid; partial has a positive paid amount below actual; paid matches the actual amount. Archived expenses are omitted from active budget totals.

Store timestamps in UTC and retain an IANA timezone such as Asia/Kolkata for display.

Add createdAt/updatedAt to mutable records. Use archivedAt/deletedAt where history or recovery is needed.

Index common access paths: workspaceId, workspaceId+createdAt, event date, RSVP status, task status/due date, token hash, vendor category/location.

Use transactions for workspace creation + initial Admin membership, invite acceptance, token rotation and bulk guest/event assignment.

Use deliberate foreign-key deletion rules. Do not cascade-delete financial or audit history casually.

Use a PostgreSQL partial unique index (custom migration if needed) to enforce at most one active guest token per guest.

# 6. Suggested enums

MembershipRole: ADMIN, MANAGER

RSVPStatus: PENDING, ACCEPTED, DECLINED

GuestSide: BRIDE, GROOM, BOTH, OTHER

ExpensePaymentStatus: PENDING, PARTIALLY_PAID, PAID

TaskStatus: PENDING, IN_PROGRESS, COMPLETED

TaskPriority: LOW, MEDIUM, HIGH

PhotoModerationStatus: PENDING, APPROVED, REJECTED

InvitationType: INITIAL_INVITATION, RSVP_REMINDER; DeliveryStatus: QUEUED, SENT, DELIVERED, FAILED

VendorBookingStatus: SHORTLISTED, CONTACTED, NEGOTIATING, BOOKED, REJECTED

QRCodePurpose: WEDDING_WEBSITE, GUEST_RSVP, PHOTO_UPLOAD

# 7. Better Auth integration

Better Auth owns its required authentication tables (for example user, session, account and verification, depending on enabled features/version). Do not duplicate password/session tables. Link the Better Auth user identity to Membership. Confirm the installed Better Auth + Prisma adapter schema requirements during implementation.

# 8. V1 exclusions

No separate Guest record for each plus-one unless independent management is required.

No event-level RSVP; RSVP remains wedding-wide.

No accommodation or guest travel tables.

No vendor accounts, vendor portal, vendor payment or marketplace transaction tables.

No payment gateway, automated WhatsApp API, chat, event sourcing or microservices.

No image binaries in PostgreSQL.

# 9. Implementation checks before Prisma schema

Choose one ID strategy compatible with Better Auth; UUID is a sensible default.

Define deletion and retention rules for accounts, workspaces, guests, photos and activity logs.

Decide whether photo-upload QR uses a workspace-scoped upload token or a rate-limited public upload endpoint.

Define how vendor directory records are sourced and moderated; never populate it with invented businesses.

Review exact nullability, field types, indexes and onDelete behavior while creating Prisma schema/migrations.

Verify provider limits, backups, storage and data-region requirements before production.

# 10. Major logical relationships (ERD)

erDiagram
 USER ||--o{ MEMBERSHIP : joins
 WEDDING_WORKSPACE ||--o{ MEMBERSHIP : has
 WEDDING_WORKSPACE ||--o{ WORKSPACE_INVITATION : sends
 WEDDING_WORKSPACE ||--o{ GUEST_GROUP : has
 WEDDING_WORKSPACE ||--o{ GUEST : contains
 GUEST_GROUP o|--o{ GUEST : groups
 WEDDING_WORKSPACE ||--o{ EVENT : schedules
 GUEST ||--o{ GUEST_EVENT : assigned
 EVENT ||--o{ GUEST_EVENT : includes
 GUEST ||--o| RSVP : responds
 GUEST ||--o{ GUEST_INVITATION_TOKEN : receives
 WEDDING_WORKSPACE ||--o{ EXPENSE : tracks
 WEDDING_WORKSPACE ||--o{ TASK : manages
 MEMBERSHIP o|--o{ TASK : assigned
 VENDOR ||--o{ WORKSPACE_VENDOR : shortlisted
 WEDDING_WORKSPACE ||--o{ WORKSPACE_VENDOR : shortlists
 WEDDING_WORKSPACE ||--o| WEDDING_WEBSITE : publishes
 WEDDING_WORKSPACE ||--o{ ANNOUNCEMENT : posts
 WEDDING_WORKSPACE ||--o{ LIVESTREAM : configures
 WEDDING_WORKSPACE ||--o{ GALLERY_ALBUM : owns
 GALLERY_ALBUM o|--o{ PHOTO : contains
 WEDDING_WORKSPACE ||--o{ PHOTO : receives
 WEDDING_WORKSPACE ||--o{ QR_CODE : generates
 WEDDING_WORKSPACE ||--o{ ACTIVITY_LOG : records

End of Wedora Database Design v1.0
