# Wedora
## Product Requirements Document (PRD) v1.0

**Product:** Wedora  
**Version:** 1.0  
**Status:** Finalized Product Requirements  
**Product Type:** Wedding Management SaaS Platform  
**Initial Target Market:** India  
**Primary Objective:** Build a publicly accessible, production-oriented application for real-world use, learning and portfolio development.

---

# 1. Product Overview

## 1.1 What is Wedora?

Wedora is a mobile-first wedding planning and management platform that helps couples and their families organize wedding activities from one centralized workspace.

Managing an Indian wedding involves coordinating guests, multiple ceremonies, invitations, expenses, vendors, family responsibilities and photographs.

Wedora simplifies this process by bringing wedding planning, family collaboration and guest experiences together.

Guests can access wedding information through a shared wedding link or personalized invitation link without creating an account or installing an application.

## 1.2 Product Vision

Make wedding planning simple, organized and accessible for everyone involved, particularly Indian couples, parents and families.

## 1.3 Target Users

1. Couples planning their wedding.
2. Parents and family members organizing wedding activities.
3. Wedding guests.
4. People discovering wedding service providers.

---

# 2. User Roles and Permissions

Wedora has three primary user types.

## 2.1 Admin

Bride and Groom.

Both partners have Admin privileges.

Responsibilities:
- Create and manage the wedding workspace.
- Invite the other partner as Admin.
- Invite family members as Managers.
- Manage guests and events.
- Manage expenses and budgets.
- Manage invitations and notifications.
- Manage vendors.
- Manage galleries and livestreams.
- Manage workspace settings.
- Activate or deactivate the public wedding website.
- Manage important workspace-level operations.

## 2.2 Manager

Family members.

Managers have shared operational permissions.

They can:
- Add, edit and manage guests.
- Create and manage events.
- Include or exclude guests from events.
- Manage expenses.
- Create and assign tasks.
- Manage vendors.
- Manage albums and photographs.
- Approve or reject guest photo uploads.
- Manage operational wedding information.

Managers cannot change critical workspace settings or manage Admin membership.

## 2.3 Guest

Guests do not need an account.

They can:
- View wedding information.
- View event schedules.
- Accept or decline invitations.
- Update their RSVP.
- View published photo albums.
- Upload wedding photographs.
- Access YouTube livestreams.
- Access wedding information through QR codes.

---

# 3. Authentication and Wedding Workspace

## 3.1 Registration and Authentication

- Email and password registration.
- Login and logout.
- Password reset.
- Secure session management.
- User profile management.
- Server-side authorization.

## 3.2 Wedding Creation

The first Admin creates the wedding workspace.

The second partner:
1. Receives an Admin invitation.
2. Registers or logs in.
3. Opens the invitation link.
4. Accepts the invitation.
5. Joins the existing wedding workspace as Admin.

Family members follow the same invitation process but receive the Manager role.

## 3.3 Workspace Rules

- One wedding workspace per account in V1.
- Two Admins per wedding: Bride and Groom.
- Multiple Managers supported.
- All Managers have shared operational permissions.
- Every wedding has isolated data.
- Each wedding receives a unique public URL.
- Users cannot access another wedding's private information.

---

# 4. Wedding Dashboard

The dashboard provides an overview of wedding activities.

### Dashboard components

- Wedding countdown.
- Total guest count.
- RSVP statistics.
- Upcoming events.
- Total estimated budget.
- Total actual expenses.
- Remaining budget.
- Pending tasks.
- Recently added guests.
- Recent activities.

The dashboard must be responsive, readable and easy to understand.

---

# 5. Event Management

Users can manage multiple wedding functions.

### Features

- Create events.
- Edit events.
- Delete events.
- Event name.
- Event description.
- Event date and time.
- Venue and location.
- Additional instructions.
- Event-specific guest lists.

### Guest-event assignment logic

Every newly added guest is automatically included in all existing wedding events.

When a new event is created, all existing guests are automatically included.

Admins and Managers can:
- Exclude individual guests from specific events.
- Add previously excluded guests back.
- View event-specific guest lists.
- View the total invited guest count for each event.

Changes to one event's guest list must not affect other events.

### Example

A wedding has 200 guests and four events.

Initially, all 200 guests are included in all four events.

If 30 guests are excluded from the Mehendi:
- Mehendi: 170 guests.
- Haldi: 200 guests.
- Wedding: 200 guests.
- Reception: 200 guests.

RSVP remains overall for the wedding, not event-specific.

---

# 6. Guest Management

A centralized guest database.

## 6.1 Guest Information

- Full name.
- Email address (optional).
- Phone number (optional).
- Family/group.
- Bride-side or Groom-side.
- Accompanying guest information.
- Invitation status.
- RSVP status.
- Notes.

At least one contact method is required when sending an invitation through email or WhatsApp, but neither is mandatory merely to create a guest record.

## 6.2 Features

- Add guests.
- Edit guest information.
- Delete or archive guests.
- Search guests.
- Filter guests.
- Sort guests.
- Group guests.
- Import guests through CSV.
- View event assignments.
- View RSVP responses.
- View invitation history.

---

# 7. Invitations and Notifications

## 7.1 Email Invitations

- Send invitations individually.
- Personalized email templates.
- Include wedding information.
- Include the guest's unique invitation link.
- Track invitation status.
- Handle failed email delivery.
- Resend invitations.
- Maintain invitation history.

Email delivery status should reflect what the email provider actually reports. Sending an email does not guarantee that the recipient has read it.

## 7.2 WhatsApp Reminders

Automatic WhatsApp API integration is excluded from V1.

Instead:
- Provide a WhatsApp reminder button.
- Generate a pre-filled message.
- Open WhatsApp with the message.
- The user manually presses Send.

## 7.3 Email Reminders

Reminders are manually initiated by an Admin.

Workflow:
1. Admin opens the pending RSVP guest list.
2. Selects one or more guests.
3. Clicks Send Reminder.
4. Wedora sends individual reminder emails.
5. Reminder history is updated.

No automatic scheduled reminder system in V1.

The application should prevent accidental duplicate sends and show delivery failures.

---

# 8. RSVP Management

RSVP means asking guests to confirm whether they will attend the wedding.

## 8.1 Guest Functionality

- Accept invitation.
- Decline invitation.
- Update RSVP response.
- Enter the number of accompanying guests.
- Optionally provide a message.

The accompanying guest count represents additional people accompanying the primary invited guest.

The total expected attendance is calculated using the primary guest plus accompanying guests.

## 8.2 Admin Functionality

- View accepted invitations.
- View declined invitations.
- View pending responses.
- View RSVP statistics.
- Search and filter responses.
- View expected attendance.
- View individual guest responses.

## 8.3 RSVP Rules

- One overall RSVP per guest.
- No separate RSVP for individual events.
- Guests can update their response through their personalized invitation link.
- Accompanying guest counts can be updated with the response.
- RSVP changes should be reflected in the dashboard.

---

# 9. Expense Management

Manage the complete wedding budget.

## 9.1 Budget Management

- Set overall wedding budget.
- Update budget.
- View total spending.
- View remaining budget.

## 9.2 Expense Records

Each expense contains:
- Expense title.
- Category.
- Description.
- Estimated amount.
- Actual amount.
- Payment status.
- Payment date.
- Notes.

### Payment statuses

- Paid.
- Pending.
- Partially Paid.

### Expense categories

- Venue.
- Catering.
- Decoration.
- Photography.
- Clothing.
- Jewellery.
- Makeup.
- Entertainment.
- Miscellaneous.

## 9.3 Reports

- Total expenditure.
- Category-wise spending.
- Budget versus actual spending.
- Pending payments.

All Admins and Managers can access expenses.

---

# 10. Task Management

A collaboration system for family members.

### Features

- Create tasks.
- Edit tasks.
- Delete tasks.
- Assign tasks to Admins or Managers.
- Set deadlines.
- Set priority.
- Update task status.
- View pending tasks.
- View completed tasks.
- View overdue tasks.

### Task statuses

- Pending.
- In Progress.
- Completed.

Both Admins and Managers can create and assign tasks.

---

# 11. Vendor Discovery and Management

Help couples discover wedding service providers.

## 11.1 Vendor Categories

- Photographers.
- Caterers.
- Decorators.
- Makeup artists.
- Wedding venues.
- DJs.
- Mehendi artists.
- Other wedding service providers.

## 11.2 Vendor Discovery

- Browse vendor directory.
- Search vendors.
- Filter by category.
- Filter by location.
- Filter by budget.
- View vendor profiles.
- View descriptions.
- View portfolios.
- View contact information.
- Save vendors to favourites.

## 11.3 Vendor Management

- Add shortlisted vendors to the wedding.
- Track booking status.
- Record quoted prices.
- Record final prices.
- Link vendor expenses to expense management.

### V1 Scope Restriction

Wedora will provide a vendor directory and shortlisting system.

The following are excluded:
- Vendor registration portal.
- Vendor dashboards.
- Paid vendor listings.
- Online vendor bookings.
- Vendor payment processing.
- Full marketplace functionality.

Vendor information must come from legitimate data sources or manually maintained listings. Do not present fabricated vendor profiles as real businesses.

---

# 12. Public Wedding Website

Every wedding receives a unique, unlisted public website.

Example:

`wedora.com/wedding/disha-and-rahul`

## 12.1 Website Sections

- Couple information.
- Wedding invitation.
- Wedding date.
- Wedding countdown.
- Event schedule.
- Venue information.
- Location links.
- RSVP.
- Photo gallery.
- YouTube livestream.
- Important announcements.
- Contact information.

## 12.2 Privacy

- Website is accessible through its shared link.
- Website should not be indexed by search engines.
- No guest registration or login.
- Personalized invitation links provide access to guest-specific RSVP functionality.
- Public information must not expose private guest records or workspace data.

Unlisted does not mean password-protected. Anyone possessing the shared website URL can view its public information.

---

# 13. YouTube Livestream Integration

Allow couples to share wedding ceremonies with people who cannot attend physically.

### Features

- Add YouTube livestream URL.
- Edit or remove URL.
- Enable or disable livestream visibility.
- Display livestream on the wedding website.
- Embed YouTube player when available.
- Display an appropriate message when the livestream is unavailable.

YouTube handles video streaming infrastructure.

Wedora only manages the integration and presentation.

---

# 14. Wedding Gallery and Albums

Allow the couple and family to organize wedding photographs.

### Features

- Create albums.
- Edit album details.
- Delete albums.
- Upload photographs.
- Add album descriptions.
- Associate albums with events.
- View photographs in gallery layout.
- Publish or hide albums.
- Manage photographs.

Example albums:
- Haldi.
- Mehendi.
- Sangeet.
- Wedding Ceremony.
- Reception.

Only published photographs should be visible to guests.

---

# 15. Guest Photo Upload

Guests can contribute wedding photographs without creating accounts.

## 15.1 Guest Upload

- Upload photographs through the wedding website.
- Upload through a dedicated QR code.
- Select an associated event where applicable.
- Upload from mobile devices.
- Validate file types.
- Restrict file sizes.
- Store uploaded photographs securely.

## 15.2 Admin and Manager Moderation

All guest-uploaded photographs remain private until reviewed.

Admins and Managers can:
- Approve photographs.
- Reject photographs.
- Remove inappropriate photographs.
- Publish approved photographs to the appropriate gallery.

Admins and Managers can also upload photographs directly to the gallery.

---

# 16. Wedding QR Code Management

Generate separate QR codes for different wedding activities.

## 16.1 Wedding Website QR

Opens the shared public wedding website.

## 16.2 RSVP QR

Opens the personalized RSVP page for a particular guest.

Each personalized RSVP QR must contain that guest's unique invitation token.

## 16.3 Photo Upload QR

Opens the guest photo-upload page.

The upload destination must identify the correct wedding without exposing administrative access.

## 16.4 QR Code Features

- Generate QR codes.
- Download QR codes.
- Print QR codes.
- Regenerate QR codes when necessary.
- Ensure QR destinations remain valid.
- Display the purpose of each QR code.

QR codes must never grant Admin or Manager access.

---

# 17. Secure Invitation Token Management

This is a critical security requirement.

## 17.1 Token Generation

Every guest receives a unique invitation token.

Requirements:
- Use a cryptographically secure random number generator.
- Generate at least 256 bits of randomness.
- Never use sequential IDs, phone numbers, names or predictable identifiers.
- Store token hashes in the database.
- Do not store raw invitation tokens unnecessarily.

## 17.2 Token Usage

The same unique guest token is used for:
- Personalized invitation access.
- Guest-specific RSVP.
- Personalized RSVP QR codes.

## 17.3 Token Security

- Support token revocation.
- Support token regeneration.
- Validate tokens server-side.
- Apply rate limiting.
- Avoid exposing tokens in application logs.
- Use HTTPS.
- Protect sensitive endpoints.
- Prevent tokens from granting administrative privileges.

If a token is regenerated, previously issued personalized links and QR codes using that token must no longer work.

---

# 18. Family and Role Management

### Features

- Invite family members.
- Assign Manager role.
- Accept invitations.
- Remove Managers.
- View workspace members.
- Manage Admin membership.
- Display member information.

### Invitation Workflow

1. Admin enters the family member's email address.
2. Wedora generates a secure invitation link.
3. The family member opens the link.
4. They register or log in.
5. They review and accept the invitation.
6. They join the correct wedding workspace as a Manager.

The same workflow applies when inviting the second partner as an Admin, with the appropriate role.

Invitation links should be time-limited and revocable.

---

# 19. Settings

A dedicated settings section.

## 19.1 Wedding Settings

- Couple details.
- Wedding date.
- Wedding information.
- Public website details.
- Website activation/deactivation.

## 19.2 Member Settings

- View Admins.
- Invite Managers.
- Remove Managers.

## 19.3 Notification Settings

- Email preferences.
- Reminder preferences.

## 19.4 Gallery Settings

- Guest upload permissions.
- Photo moderation settings.

## 19.5 QR Settings

- Generate and manage QR codes.

## 19.6 Account Settings

- Profile details.
- Password management.
- Account deletion.

---

# 20. Activity History

Maintain a record of important workspace activities.

Examples:
- Guest added.
- Guest updated.
- Guest excluded from an event.
- Event created.
- Expense created.
- Expense updated.
- Task assigned.
- Manager invited.
- Photograph approved.
- Invitation sent.

Each record should include:
- Action.
- User who performed it.
- Date and time.
- Relevant record reference.

Activity history must not expose invitation tokens or other sensitive information.

---

# 21. Global User Experience Requirements

These requirements apply to the entire application.

## 21.1 Mobile-First Design

Wedora must work properly on:
- Android phones.
- iPhones.
- Tablets.
- Laptops.
- Desktop computers.

Requirements:
- Mobile-first layouts.
- Responsive dashboards.
- Responsive forms and tables.
- Touch-friendly controls.
- No unnecessary horizontal scrolling.
- Mobile-friendly guest management.
- Easy photo uploads from phone galleries.

## 21.2 Parent-Friendly Experience

The application must be usable by non-technical family members.

Requirements:
- Simple navigation.
- Readable typography.
- Clear buttons and labels.
- Large interactive elements.
- Minimal steps.
- Familiar terminology.
- Helpful validation messages.
- Confirmation before destructive actions.
- Clear success and error messages.

Avoid unnecessary technical terminology.

## 21.3 Minimal Guest Friction

Guests should not need:
- Account registration.
- Login credentials.
- Passwords.
- Application installation.

Guest workflows should be accessible through links and QR codes.

RSVP and photo upload should be straightforward on mobile devices.

## 21.4 Bilingual Support

English and Hindi support from V1.

Requirements:
- Language switcher.
- Translated navigation.
- Translated forms.
- Translated validation messages.
- Translated public wedding pages.
- Consistent translation across the application.

All UI text must use translation keys rather than hardcoded strings.

## 21.5 Indian Context

- Indian Rupee (INR).
- Indian phone number support (+91).
- Indian date conventions.
- Asia/Kolkata timezone by default.
- Indian wedding event examples.
- Indian names and address formats.
- English and Hindi support.

Store dates and times consistently, while displaying them according to the wedding's configured timezone.

---

# 22. Security and Privacy Requirements

Security must be considered from the beginning.

## 22.1 Authentication Security

- Secure password handling.
- Session management.
- Protected management routes.
- Server-side authorization.
- Secure invitation acceptance.

## 22.2 Role-Based Access

- Admin and Manager authentication.
- Role-based authorization.
- Workspace-level data isolation.
- Guests cannot access management APIs.
- Guest tokens cannot grant administrative privileges.
- Public APIs expose only intended information.

## 22.3 File Security

- Validate uploaded file types.
- Enforce file size limits.
- Protect private uploads.
- Prevent unauthorized access to unpublished photographs.
- Restrict upload abuse.
- Avoid exposing private storage locations.

## 22.4 Application Security

- HTTPS.
- Input validation.
- Rate limiting.
- Secure session handling.
- Protection against common web vulnerabilities.
- Appropriate error handling.
- No sensitive secrets in frontend code.

## 22.5 Privacy

- Do not expose guest contact details publicly.
- Keep unapproved photographs private.
- Avoid exposing sensitive invitation tokens.
- Apply data isolation across weddings.
- Provide appropriate account and wedding deletion workflows.

---

# 23. Non-Functional Requirements

| Area | Requirement |
|---|---|
| Performance | Fast loading and responsive interactions |
| Scalability | Multiple independent wedding workspaces |
| Availability | Graceful handling of third-party failures |
| Security | Secure authentication and authorization |
| Maintainability | Modular, understandable codebase |
| Accessibility | Readable and keyboard-friendly interface |
| Reliability | Appropriate error handling and validation |
| Testing | Unit, integration and end-to-end tests |
| Localization | English and Hindi |
| Responsiveness | Mobile, tablet and desktop |
| Data integrity | Appropriate database constraints and transactions |

---

# 24. Technology and Budget Principles

Wedora should use free and open-source technologies wherever practical.

## 24.1 Proposed Technology Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js |
| Language | TypeScript |
| Styling | Tailwind CSS |
| UI Components | shadcn/ui |
| Backend | Node.js with Next.js Route Handlers |
| Database | PostgreSQL |
| ORM | Prisma |
| Authentication | Better Auth |
| Validation | Zod |
| Email | Resend or Brevo |
| Testing | Vitest and Playwright |
| Version Control | GitHub |
| CI/CD | GitHub Actions |
| Deployment | Free-tier-compatible hosting |
| File Storage | Free-tier-compatible object storage |

These are proposed technologies and will be finalized during architecture design.

## 24.2 Budget Constraints

- Prefer free services.
- Prefer open-source libraries.
- Avoid paid APIs when free alternatives exist.
- Avoid unnecessary subscriptions.
- Keep recurring infrastructure expenses as close to zero as possible.
- Allow small, justifiable expenses when required.
- Avoid services that become unexpectedly expensive with usage.

No paid WhatsApp API or paid AI API is required for V1.

Free-tier usage limits, commercial-use restrictions and deployment policies must be checked before selecting providers.

---

# 25. Scope Exclusions

The following are explicitly excluded from the current scope:

- Accommodation management.
- Guest travel information management.
- Automatic WhatsApp messaging.
- Payment gateway.
- Vendor payment processing.
- Full vendor marketplace.
- Vendor registration portal.
- AI wedding assistant.
- Seating arrangement management.
- Native Android/iOS application.
- Multiple wedding workspaces per account.
- Automatic scheduled email reminders.

These features must not be added without a future scope decision.

---

# 26. Implementation Phases

## Phase 1: Foundation

- Project setup.
- Authentication.
- Database setup.
- Wedding workspace.
- Admin and Manager roles.
- Authorization.
- Responsive application layout.
- English/Hindi localization foundation.

## Phase 2: Core Wedding Management

- Dashboard.
- Event management.
- Guest management.
- Event-specific guest assignments.
- RSVP.
- Expense management.
- Task management.

## Phase 3: Invitations and Public Website

- Email invitations.
- Secure guest invitation tokens.
- Personalized invitation pages.
- WhatsApp reminder links.
- Manual email reminders.
- Public wedding website.
- Guest RSVP experience.
- Wedding QR codes.

## Phase 4: Wedding Experience

- Vendor discovery.
- Vendor shortlisting.
- YouTube livestream.
- Gallery and albums.
- Guest photo uploads.
- Photo approval workflow.
- Separate QR code destinations.

## Phase 5: Quality and Deployment

- Activity history.
- Security testing.
- Unit testing.
- Integration testing.
- End-to-end testing.
- Performance optimization.
- Accessibility testing.
- Mobile testing.
- Deployment.
- Documentation.

---

# 27. Product Success Criteria

Wedora V1 will be considered successful when:

1. A couple can create and manage a wedding workspace.
2. The second partner can join as an Admin.
3. Family members can join as Managers.
4. Guests and events can be managed successfully.
5. Guest-event exclusions work correctly.
6. Guests can RSVP without creating accounts.
7. Accompanying guest counts are handled correctly.
8. Expenses and budgets are calculated correctly.
9. Tasks can be assigned and tracked.
10. Individual email invitations can be sent.
11. Admins can manually send RSVP reminders.
12. WhatsApp reminder links work.
13. The public wedding website is accessible through its unlisted URL.
14. Invitation tokens are secure and unique.
15. Guests can upload photographs.
16. Admins and Managers can approve photographs.
17. Albums and livestreams work.
18. The vendor directory is usable.
19. All three QR code types work correctly.
20. English and Hindi interfaces work.
21. The entire application is mobile-friendly.
22. Data belonging to different weddings remains isolated.
23. Guest contact details and unpublished photographs remain private.

---

# 28. Final Product Philosophy

Wedora is not intended to be an unnecessarily complicated wedding ERP.

It should be a simple, reliable and useful platform that brings wedding planning, family coordination and guest experiences together.

### For couples

Everything important about their wedding is organized in one place.

### For parents and family

Managing wedding activities should be straightforward, even without technical knowledge.

### For guests

Accessing invitations, responding to RSVP, viewing photographs and watching livestreams should require minimal effort.

### For developers and maintainers

The engineering underneath should be professional, secure, maintainable and scalable, even though the user experience remains simple.

**Build a product people can genuinely use, not just a project that looks impressive in a repository.**

---

**Document Status: PRD v1.0 – Finalized**

This document is the baseline product specification for Wedora's initial development. Any significant change to features or workflows should be treated as a scope revision rather than silently added during implementation.