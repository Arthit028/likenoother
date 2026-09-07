# Store email setup

The Stripe webhook sends the buyer a payment confirmation after a paid checkout. It also records the delivery attempt in `order_email_deliveries`, so failed messages can be retried from the admin order page. Shipping and refund messages use the same delivery path.

Set these server-only variables in Vercel Production:

| Variable | Value |
|---|---|
| `RESEND_API_KEY` | Resend API key for the verified sending domain |
| `ORDER_EMAIL_FROM` | `Likenoother <orders@likenoother.studio>` (or another verified sender) |
| `STRIPE_WEBHOOK_SECRET` | The signing secret for `/api/stripe/webhook` |

In Stripe, point the production webhook to:

`https://www.likenoother.studio/api/stripe/webhook`

Subscribe addresses are stored in `newsletter_subscribers` by `/api/newsletter`. Apply migration `008_newsletter_subscribers.sql` before using the footer sign-up form.
