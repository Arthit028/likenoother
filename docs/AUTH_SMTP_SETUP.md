# Auth email setup with Resend

Resend is the recommended free SMTP provider for Likenoother staging. Its free plan currently includes 100 transactional emails per day and 3,000 per month. The Supabase built-in provider is limited to 2 emails per hour.

## 1. Create and verify a Resend sender

1. Create a Resend account at [resend.com](https://resend.com).
2. In **Domains**, add a domain you control. A dedicated subdomain such as `auth.likenoother.com` is preferable for authentication mail.
3. Copy the SPF and DKIM records Resend provides into GoDaddy DNS, then wait until Resend reports the domain as verified.
4. Create an API key in Resend. Treat this as the SMTP password and keep it private.

## 2. Configure Supabase Auth

In Supabase, open **Authentication → Configuration → SMTP Settings** and enter:

| Field | Value |
|---|---|
| SMTP host | `smtp.resend.com` |
| SMTP port | `587` |
| Username | `resend` |
| Password | Your Resend API key |
| Sender email | `no-reply@auth.likenoother.com` |
| Sender name | `Likenoother` |

Enable external email delivery and send a test message. Resend documents ports 25, 465, 587, 2465, and 2587; port 587 uses STARTTLS. See [Resend SMTP credentials](https://resend.com/docs/send-with-smtp) and [Supabase custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp).

## 3. Test the app

Wait at least 60 seconds after the last failed request, then request a new link at `http://localhost:3010/account`. Test both the administrator address and one approved teammate. The email should return through `/auth/callback` and route an admin profile to `/admin`.

Do not put the Resend API key in `.env.local`, `NEXT_PUBLIC_*`, GitHub, or Vercel client variables. Supabase stores and uses the SMTP password for Auth delivery. Keep application server secrets such as `SUPABASE_SECRET_KEY` server-only.
