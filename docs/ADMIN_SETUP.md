# Likenoother product admin setup

The storefront continues to use the bundled catalog until Supabase is configured. Do not switch production traffic before completing these steps in a staging Supabase project.

1. Create a Supabase project and copy `.env.example` to `.env.local`.
2. Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and the server-only `SUPABASE_SECRET_KEY`. Legacy anon and service-role keys remain supported by the code as fallbacks.
3. In Supabase **Authentication → URL Configuration**, set the local Site URL to `http://localhost:3010` and add `http://localhost:3010/**` as a Redirect URL. The app exchanges passwordless links at `/auth/callback`.
4. Apply every numbered file in `supabase/migrations` in order, including `008_newsletter_subscribers.sql`, in the Supabase SQL editor or migration workflow.
5. Run `npm run seed:catalog` once to copy the existing static catalog into Supabase.
6. Sign in once through `/account` with the first administrator's email address.
7. In the Supabase table editor, update that user's `profiles.role` from `customer` to `admin`. This manual bootstrap prevents a public user from granting themselves admin access.
8. Open `/admin`. Add other approved teammates from **Team**; invited users receive the same admin role.
9. Create and preview a draft product. A product requires at least one enabled variant and a Hero image before it can be published.
10. Open **Journal** in the admin navigation to draft and publish studio stories. Published entries appear automatically at `/journal`.

## Vercel staging

Add the same three Supabase variables to the Vercel Preview environment, using staging credentials. Keep the service-role key server-only. After admin, public catalog, image, cart, and checkout tests pass, configure separate production credentials and seed production before deploying.

## Media

Product media is stored in the private `product-media` bucket. Accepted formats are JPEG, PNG, WebP, and AVIF, up to 12 MB per file. Public image responses are authorized through product publication state; draft images are available only to admins.

## Configurable preview layers

For a multi-part product, add one Color selector option per physical part, then upload one transparent PNG or WebP layer for each option choice under **Combination preview layers**. Every layer must use the same square canvas and alignment (the default template is 1600 × 1600); the editor previews the stack but does not auto-crop or reposition assets. The storefront composes a complete layer set for the selected colors and falls back to the normal Hero photo until every required layer is present. Color combinations continue to use the product's existing made-to-order SKU and price, while both selections are recorded in the cart and checkout configuration.
