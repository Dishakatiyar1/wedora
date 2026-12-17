# Wedora

Wedora is a wedding planning workspace for couples and their teams. It brings guest management, event schedules, invitations, budgets, tasks and a shareable wedding website together in one responsive application.

Preview the [production deployment](https://wedora-ebon.vercel.app). The custom domain [thewedora.in](https://thewedora.in) is configured in Vercel and awaits DNS activation.

Watch the [Wedora walkthrough on Google Drive](https://drive.google.com/file/d/1r2OP5bAfQgQyw4ktY6gxBrTXml3aPU-y/view?usp=drive_link) for a tour of the public site and wedding workspace.

## Features

- **Wedding workspace** — private dashboards, wedding settings and Admin/Manager membership.
- **Guests and RSVPs** — guest groups, CSV import/export, event assignments and personal RSVP links.
- **Events** — ceremony schedules, locations and guest lists.
- **Invitations** — transactional email delivery, status history and resending.
- **Budget and tasks** — expenses, payment tracking, task assignments and due dates.
- **Vendors** — private shortlists, booking status and linked expenses.
- **Wedding website** — draft preview, publishing, selected events, announcements and optional livestream.
- **Gallery** — albums, photo uploads, square thumbnails and a full-screen viewer.
- **Activity history** — searchable workspace changes with sensitive values excluded.

## Stack

Next.js App Router, React, TypeScript, PostgreSQL, Prisma, Better Auth and Resend. Image processing uses Sharp.

## Local development

Use Node.js 22 or newer and a PostgreSQL database.

~~~bash
npm install
cp .env.example .env
npm run db:generate
npm run db:deploy
npm run dev
~~~

Open [http://localhost:3000](http://localhost:3000). Configure the variables in `.env` before starting. A strong `BETTER_AUTH_SECRET` and a valid `DATABASE_URL` are required. See [database setup](docs/DATABASE_SETUP.md).

For email, configure `EMAIL_PROVIDER=resend`, `RESEND_API_KEY` and `EMAIL_FROM_ADDRESS` with a verified sending domain. Set `APP_URL` and `BETTER_AUTH_URL` to the application origin. Gmail SMTP is also supported for local development with a Google App Password.

## Checks

~~~bash
npm test
npm run typecheck
npm run lint
npm run build
~~~

## Deployment

Wedora is configured for Vercel with PostgreSQL and Resend. Follow the [production domain guide](docs/PRODUCTION_DOMAIN.md) for DNS, sender verification and environment variables. Apply committed migrations with `npm run db:deploy` before deploying against a new database.

## Project layout

- `src/app/` — pages and API route handlers
- `src/components/` — shared interface components
- `src/lib/` — server integrations and domain logic
- `prisma/` — database schema and migrations
- `docs/` — architecture, API design and project progress

## Privacy

Workspace data requires membership. Public wedding pages expose only published content. Personal RSVP links are scoped to their invitation. Gallery images are currently stored as processed JPEG bytes in PostgreSQL; consider object storage for larger deployments.

Keep `.env` files, API keys and database credentials out of Git.
