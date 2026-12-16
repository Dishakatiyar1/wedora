# Wedora production domain

The production domain is `thewedora.in`. The Vercel project is `wedora` and the Resend domain is registered for sending.

## GoDaddy DNS

Complete the required .IN KYC verification in GoDaddy if domain controls are restricted. Keep existing unrelated records.

Vercel's project verification recommended these apex records at setup time. Recheck with `vercel domains verify thewedora.in` before changing them.

| Type | Name | Value |
| --- | --- | --- |
| A | @ | 216.198.79.1 |
| A | @ | 64.29.17.1 |

Resend requires the following records. Copy the full DKIM value from the domain's DNS records in Resend.

| Type | Name | Value |
| --- | --- | --- |
| TXT | resend._domainkey | DKIM value shown in Resend |
| MX | send | feedback-smtp.us-east-1.amazonses.com (priority 10) |
| TXT | send | v=spf1 include:amazonses.com ~all |
| CNAME | rsend | send.forge.rmta.net |

Use the exact values currently shown by Resend if they change. Verify the domain in Resend after DNS propagates.

## Vercel production environment

Set `APP_URL` and `BETTER_AUTH_URL` to `https://thewedora.in`, `EMAIL_PROVIDER` to `resend`, and `EMAIL_FROM_ADDRESS` to `Wedora <no-reply@thewedora.in>`. Configure `DATABASE_URL`, `BETTER_AUTH_SECRET` and `RESEND_API_KEY` as encrypted environment variables. Never commit their values.

Deploy after DNS and Resend verification. Password resets, workspace invitations and guest invitations use the shared transactional email provider.
