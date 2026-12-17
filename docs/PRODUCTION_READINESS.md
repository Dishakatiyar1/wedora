# Production readiness

## Current decision

The code is a release candidate. Local PostgreSQL integration checks passed. Production approval still requires staging configuration and real email delivery checks. The review did not change the live database or send email.

## Release preparation

1. Configure `DATABASE_URL` and, where needed, `DIRECT_URL` for the intended database. Back it up and confirm a restore procedure.
2. Set `APP_URL` and `BETTER_AUTH_URL` to `https://thewedora.in`, set a unique `BETTER_AUTH_SECRET` of at least 32 characters, and configure `EMAIL_PROVIDER=resend`, `RESEND_API_KEY`, and `EMAIL_FROM_ADDRESS` with a verified sender. Keep secrets in the hosting environment.
3. Apply migrations using `npm run db:deploy` against staging first. The new `202612170001_auth_rate_limits` migration is required for authentication and public upload rate limits. Apply it to production before deploying this code.
4. Run `npm ci`, `npm run db:generate`, `npm test`, `npm run typecheck`, `npm run lint`, and `npm run build` in CI. Check the deployed domain, HTTPS, and email sender verification.
5. Configure error monitoring and alerting for email failures, database errors, and rate limiting. Restrict access to logs and database backups. Schedule cleanup of `rateLimit` rows whose `lastRequest` is older than 24 hours if traffic does not regularly trigger automatic pruning.

## Staging acceptance checks

Use a separate staging database, a test sender or email sink, and disposable accounts. Check:

- Register, open the verification email, sign in and sign out. Existing unverified accounts must verify by signing in with their password and opening the new link.
- Create a wedding, invite a second Admin, accept with the matching verified address, and invite/remove a Manager. Confirm another workspace cannot be read or modified and Admin removal is rejected.
- Create/edit/archive guests and groups; send an invitation, submit an RSVP from its link, and check the dashboard. Check expired and revoked links.
- Create events and assign guests; check wedding time zones and invalid date ranges. Create expenses, payments, tasks, and vendors; check validation and totals.
- Publish and unpublish a wedding website. Check private fields are not public. Upload photos, open successive images, and verify upload restrictions and album visibility.
- Reset a password through the delivered email, confirm old sessions are revoked, and check expired/reused links. Verify rate limits across multiple instances and concurrent requests.
- Review phone, tablet and desktop navigation, keyboard focus, loading and error states. Verify direct links and refreshes.

## Evidence and limits

The local run passed 154 Vitest cases, 11 Playwright browser checks (desktop, tablet and mobile), and 2 PostgreSQL integration checks. Vitest covers route behavior, permissions, validation, email formatting, and account form interactions using mocks. Run `npx playwright install chromium` once, then `npm run test:e2e`.

Browser review also covered the local production build. Public browser tests use an unreachable database and disabled email delivery. `npm run test:integration` exercises authenticated planning, membership isolation, RSVPs, vendors, website publication, gallery uploads, and shared rate limits against a disposable PostgreSQL database. Set `WEDORA_TEST_DATABASE_URL` to a loopback database ending in `_test` after applying migrations. The integration runner rejects other hosts and database names. GitHub Actions provisions PostgreSQL for these checks.

Real email delivery, verification links, and the deployed environment still require staging checks. The local integration run uses disabled email delivery and seeded verified accounts.

For Vercel, the rate limiter relies on the platform replacing `X-Forwarded-For`. If hosting behind a different proxy, ensure it overwrites that header before exposing the app.
