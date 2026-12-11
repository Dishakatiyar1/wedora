# Database setup

Wedora uses PostgreSQL, Prisma ORM 7, and Better Auth's Prisma adapter. The Prisma schema and first migration are ready. The database host is not chosen or connected yet.

## Create a hosted PostgreSQL database

Neon is a straightforward hosted option from the providers listed in the architecture plan. Create a project in the Neon Console, then choose **Connect** and copy both connection strings:

- Put the pooled string (hostname includes `-pooler`) in `DATABASE_URL`.
- Put the direct/unpooled string in `DIRECT_URL` for Prisma migrations.

Create `.env.local` in the repository root by copying `.env.example`, then fill in the database values and `BETTER_AUTH_SECRET`. Generate the secret in PowerShell with:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

Set `BETTER_AUTH_SECRET` to the printed value. Keep `.env.local` private; it is ignored by Git.

## Configure password reset email

Wedora sends password reset messages through Resend. Create an account at [resend.com](https://resend.com/signup), then:

1. In Resend, create an API key with **Sending access** and copy it once.
2. Add a sending domain in Resend and complete its DNS verification. Use an address on that verified domain for the sender.
3. Add these values to `.env.local`:

   ```dotenv
   RESEND_API_KEY=re_your_key
   EMAIL_FROM_ADDRESS="Wedora <auth@your-verified-domain.com>"
   ```

   Replace both examples with your actual key and verified sender address. Keep the API key private and do not paste it into chat or commit it.
4. Set `BETTER_AUTH_URL` to the address where the app runs. For local development, keep `http://localhost:3000`.
5. Restart `npm run dev`, then use **Forgot password** with an account email. Check Resend's Logs if delivery fails.

The reset form and email callback are connected to Better Auth. Reset emails will not be deliverable until the Resend key and a verified sender domain are configured. For production, set the same variables in the hosting provider and set `BETTER_AUTH_URL` to the production site URL.

## Apply the schema

From the repository root, run:

```powershell
npm install
npm run db:generate
npm run db:migrate -- --name init
```

The migration creates Better Auth's user, account, session, and verification tables, plus the first workspace, membership, and workspace-invitation tables. `npm run db:studio` opens Prisma Studio to inspect the database.

For later production deployments, configure the same environment variables in the hosting platform and run `npm run db:deploy` as a deployment step. Do not use `db:migrate` against production; it is the interactive development command.

## Current scope

The sign-up/sign-in/password-reset screens are connected to Better Auth. PostgreSQL must be reachable and its migration applied before account operations work. Password reset also requires the Resend setup above. Additional wedding domain tables will arrive with their implementation phases.
