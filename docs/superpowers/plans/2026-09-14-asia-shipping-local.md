# Asia-first shipping with billable weight Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a localhost-first shipping flow that keeps prices in THB, supports selected Asian destinations, and calculates the shipping charge from the higher of actual or volumetric packed weight.

**Architecture:** A server-owned `lib/shipping.ts` module will map country codes to Asian zones, calculate order billable weight from packed variant data, and select a placeholder THB tier. The cart will collect only the destination country; the checkout API will recompute the quote, create one fixed Stripe shipping option, and persist the quote metadata. Packed weight and dimensions will be editable per product variant in the existing admin editor, with a 1.5 kg / 30 × 20 × 15 cm initial package profile for existing lighting variants.

**Tech Stack:** Next.js App Router, TypeScript, Zod, Stripe Checkout, Supabase/Postgres, React client state, Node test runner.

**Spec:** `docs/superpowers/specs/2026-09-14-international-shipping-design.md`

## Global Constraints

- Keep product prices, shipping charges, orders, emails, and refunds in THB.
- Support only configured Asian destinations in this phase; Thailand remains free shipping.
- Calculate `billableKg = max(actualKg, volumetricKg)` with `volumetricKg = L × W × H / 5000`, then round up to 0.5 kg.
- The browser sends a country code only; the server owns country maps, package data, tiers, and the final fee.
- Missing or invalid package data blocks overseas checkout with a clear error.
- Stripe hosted Checkout receives one fixed THB shipping option and `allowed_countries: [countryCode]`.
- Use `['card', 'promptpay']` for Thailand and `['card']` for overseas destinations.
- Do not enable Stripe Adaptive Pricing.
- Preserve promotion-code support, idempotent webhook handling, and unrelated dirty worktree changes.

---

### Task 1: Add the shipping domain module and tests

**Files:**
- Create: `lib/shipping.ts`
- Create: `tests/shipping.test.ts`
- Modify: `lib/checkout.ts`
- Modify: `tests/catalog-checkout.test.ts`

**Interfaces:**
- `PackageSpec = { weightKg: number; lengthCm: number; widthCm: number; heightCm: number }`.
- `ShippingQuote = { countryCode: string; zone: 'thailand' | 'southeast-asia' | 'east-asia' | 'south-asia'; billableWeightKg: number; shippingAmountBaht: number; supported: true } | { supported: false; reason: 'unsupported-country' | 'missing-package-data' | 'weight-limit' }`.
- `calculateBillableWeight(items: Array<{ quantity: number; package: PackageSpec }>): number`.
- `getShippingQuote(countryCode: string, items: Array<{ quantity: number; package?: PackageSpec }>): ShippingQuote`.
- `checkoutRequestSchema` gains `countryCode: z.string().length(2).regex(/^[A-Z]{2}$/).default('TH')` after normalizing input to uppercase.

- [ ] **Step 1: Write the failing domain tests**

Add tests for:

```ts
test('uses actual weight when it is higher than volumetric weight', () => {
  assert.equal(calculateBillableWeight([{ quantity: 1, package: { weightKg: 1.5, lengthCm: 20, widthCm: 20, heightCm: 20 } }]), 1.5);
});

test('uses volumetric weight and rounds up to the next half kilogram', () => {
  assert.equal(calculateBillableWeight([{ quantity: 1, package: { weightKg: 1.5, lengthCm: 30, widthCm: 20, heightCm: 20 } }]), 2.5);
});

test('aggregates quantity before comparing actual and volumetric weight', () => {
  assert.equal(calculateBillableWeight([{ quantity: 2, package: { weightKg: 1.5, lengthCm: 20, widthCm: 20, heightCm: 20 } }]), 3);
});

test('returns the placeholder rate for a 1.5 kg Southeast Asian lamp', () => {
  const quote = getShippingQuote('SG', [{ quantity: 1, package: { weightKg: 1.5, lengthCm: 20, widthCm: 20, heightCm: 20 } }]);
  assert.deepEqual(quote, { countryCode: 'SG', zone: 'southeast-asia', billableWeightKg: 1.5, shippingAmountBaht: 2000, supported: true });
});

test('keeps Thailand free and accepts lowercase input', () => {
  assert.deepEqual(getShippingQuote('th', [{ quantity: 1, package: { weightKg: 1.5, lengthCm: 20, widthCm: 20, heightCm: 20 } }]), { countryCode: 'TH', zone: 'thailand', billableWeightKg: 0, shippingAmountBaht: 0, supported: true });
});

test('rejects unsupported countries and orders over five kilograms', () => {
  assert.equal(getShippingQuote('US', [{ quantity: 1, package: { weightKg: 1.5, lengthCm: 20, widthCm: 20, heightCm: 20 } }]).supported, false);
  assert.deepEqual(getShippingQuote('SG', [{ quantity: 4, package: { weightKg: 1.5, lengthCm: 20, widthCm: 20, heightCm: 20 } }]), { supported: false, reason: 'weight-limit' });
});
```

- [ ] **Step 2: Run the focused tests and confirm they fail**

Run `npm test -- --test-name-pattern="weight|shipping|country"`.

Expected: FAIL because `lib/shipping.ts` and the `countryCode` schema field do not exist.

- [ ] **Step 3: Implement the minimal server-owned configuration and calculations**

Define the country maps and rates in `lib/shipping.ts`: Thailand `0`; Southeast Asia `1200/2000/3000`; East Asia `1800/2800/4000`; South Asia `2000/3000/4500`, with tier boundaries `<=1`, `<=3`, and `<=5` kg. Validate finite positive package values, sum quantity-weighted actual and volumetric weights, round with `Math.ceil(value * 2) / 2`, and return the documented unsupported result for missing packages, unsupported countries, or values above 5 kg. Add `countryCode` parsing to `checkoutRequestSchema` without trusting any client fee.

- [ ] **Step 4: Run the focused tests and confirm they pass**

Run `npm test -- --test-name-pattern="weight|shipping|country"`.

Expected: PASS for every new shipping calculation and schema assertion.

- [ ] **Step 5: Commit the domain unit**

```powershell
git add lib/shipping.ts lib/checkout.ts tests/shipping.test.ts tests/catalog-checkout.test.ts
git commit -m "feat: add Asia shipping quote calculations"
```

### Task 2: Persist packed package data in the catalog and admin editor

**Files:**
- Create: `supabase/migrations/012_shipping_package_fields.sql`
- Modify: `lib/catalog.ts`
- Modify: `lib/catalog-server.ts`
- Modify: `lib/admin/product-schema.ts`
- Modify: `lib/admin/product-repository.ts`
- Modify: `components/admin/product-editor.tsx`
- Modify: `tests/catalog-checkout.test.ts`

**Interfaces:**
- `ProductVariant.shippingPackage?: PackageSpec` in storefront catalog types.
- `ProductVariantInput.shippingWeightKg`, `packageLengthCm`, `packageWidthCm`, and `packageHeightCm` are validated finite numbers greater than zero.
- Existing lighting variants receive `1.5`, `30`, `20`, and `15` as initial packed values in the migration; new variants default to those values in the editor and can be changed before saving.

- [ ] **Step 1: Write failing catalog/admin tests**

Assert that a Supabase row with the four new numeric variant columns maps to `shippingPackage`, and that the admin schema rejects zero/negative dimensions while accepting the 1.5 kg prototype values.

- [ ] **Step 2: Run focused tests and confirm failure**

Run `npm test -- --test-name-pattern="shippingPackage|package|variant"`.

Expected: FAIL because the database fields, mapper, and schema fields are absent.

- [ ] **Step 3: Add the migration and data plumbing**

Add nullable numeric columns to `product_variants` with positive checks. Backfill only variants belonging to the published `Lighting` category with `shipping_weight_kg = 1.5`, `package_length_cm = 30`, `package_width_cm = 20`, and `package_height_cm = 15`. Extend the product select strings, DB row types, catalog mapper, admin select/upsert payloads, and product input schema. Keep objects editable but unconfigured until their package data is entered.

- [ ] **Step 4: Add editor fields and defaults**

In each variant section, add a “Packed shipping” field group with number inputs for weight (kg), length, width, and height (cm), helper text explaining that packaging is included, and values initialized to 1.5/30/20/15 for new variants. Persist the values through the existing save flow and show a validation message before save if any value is missing or non-positive.

- [ ] **Step 5: Run focused tests and confirm they pass**

Run `npm test -- --test-name-pattern="shippingPackage|package|variant"`.

Expected: PASS, including mapper and schema coverage.

- [ ] **Step 6: Commit the catalog/admin unit**

```powershell
git add supabase/migrations/012_shipping_package_fields.sql lib/catalog.ts lib/catalog-server.ts lib/admin/product-schema.ts lib/admin/product-repository.ts components/admin/product-editor.tsx tests/catalog-checkout.test.ts
git commit -m "feat: store packed shipping dimensions per variant"
```

### Task 3: Calculate and persist the quote in Checkout and Stripe webhooks

**Files:**
- Modify: `app/api/checkout/session/route.ts`
- Modify: `app/api/stripe/webhook/route.ts`
- Modify: `lib/order-repository.ts`
- Create: `supabase/migrations/013_order_shipping_quote.sql`
- Modify: `tests/catalog-checkout.test.ts`

**Interfaces:**
- Checkout request body is `{ items, note, countryCode }`.
- Stripe session metadata includes `shipping_country`, `shipping_zone`, `shipping_billable_weight_kg`, and `shipping_amount_baht`.
- Orders expose `shipping_country`, `shipping_zone`, `shipping_billable_weight_kg`, and `shipping_amount` through `OrderRow` and `orderSelect`.

- [ ] **Step 1: Write failing route/webhook contract tests**

Add tests around the pure request/session construction seams (or extract a small `buildCheckoutSessionParams` helper) asserting that Singapore receives one THB 2,000 shipping option, only card payment, `allowed_countries: ['SG']`, and the expected metadata; Thailand receives zero shipping and card + PromptPay. Add a webhook contract assertion that the final Stripe `amount_total` and `shipping_details.address.country` are stored.

- [ ] **Step 2: Run focused tests and confirm failure**

Run `npm test -- --test-name-pattern="Checkout.*shipping|shipping.*session|webhook.*shipping"`.

Expected: FAIL because checkout is hardcoded to Thailand/free shipping and the order schema has no shipping quote fields.

- [ ] **Step 3: Add order columns and extend repository types**

Create migration `013_order_shipping_quote.sql` adding nullable `shipping_country`, `shipping_zone`, `shipping_billable_weight_kg`, and `shipping_amount` columns. Extend `OrderRow`, `orderSelect`, and the insert/update projections accordingly.

- [ ] **Step 4: Integrate the authoritative quote into the checkout route**

Read and validate `countryCode`, build package inputs from each validated variant's `shippingPackage`, call `getShippingQuote`, and return a 400 message for unsupported/missing data. Add one Stripe `shipping_rate_data` option with THB amount and a clear label. Use the selected country in `allowed_countries`, choose payment methods by country, include quote metadata, and set the order's initial total to product subtotal plus shipping in satang. Preserve coupon support and the existing branding/custom text.

- [ ] **Step 5: Sync webhook shipping details and final total**

Read `session.shipping_details` first and fall back to `customer_details.address` only for legacy sessions. Update the order with the final amount, selected shipping fields, address snapshot, contact fields, and a mismatch note when Stripe's country differs from metadata. Keep idempotency and email behavior unchanged.

- [ ] **Step 6: Run focused tests and confirm they pass**

Run `npm test -- --test-name-pattern="Checkout.*shipping|shipping.*session|webhook.*shipping"`.

Expected: PASS for both domestic and Asian hosted Checkout contracts.

- [ ] **Step 7: Commit the checkout unit**

```powershell
git add app/api/checkout/session/route.ts app/api/stripe/webhook/route.ts lib/order-repository.ts supabase/migrations/013_order_shipping_quote.sql tests/catalog-checkout.test.ts
git commit -m "feat: apply Asia shipping quotes to Stripe checkout"
```

### Task 4: Add country selection and live shipping totals to `/cart`

**Files:**
- Modify: `app/cart/page.tsx`
- Modify: `components/store-provider.tsx`
- Modify: `app/globals.css`
- Modify: `tests/catalog-checkout.test.ts`

**Interfaces:**
- Cart owns `shippingCountry` with default `TH` and sends it as `countryCode`.
- A pure UI helper `getLocalShippingPreview(countryCode, items)` uses the same `lib/shipping.ts` quote calculation for display only; the server remains authoritative.

- [ ] **Step 1: Write failing UI/state tests**

Assert that the cart defaults to Thailand, selecting Singapore changes the preview from “Free” to `THB 2,000` for one 1.5 kg lamp, the total includes the preview fee, and checkout sends `countryCode: 'SG'`. Assert that unsupported countries and missing package data disable checkout with an actionable message.

- [ ] **Step 2: Run focused tests and confirm failure**

Run `npm test -- --test-name-pattern="cart.*shipping|country selector|shipping preview"`.

Expected: FAIL because the cart currently hardcodes Thailand/free shipping and sends no country.

- [ ] **Step 3: Implement the selector and summary**

Add a labeled “Shipping destination” select with Thailand, Southeast Asia, East Asia, and South Asia country options. Update the shipping line, total, VAT/customs copy, and checkout request body from the selected country. Explain that overseas duties/taxes are not included and that the final address must match the selected country.

- [ ] **Step 4: Implement responsive styling**

Use the existing paper/ink/red visual system; keep the selector prominent above the secure checkout button, show the billable-weight explanation only when an overseas quote is selected, and ensure the layout remains usable on phone widths without changing unrelated cart styling.

- [ ] **Step 5: Run focused tests and confirm they pass**

Run `npm test -- --test-name-pattern="cart.*shipping|country selector|shipping preview"`.

Expected: PASS with domestic, supported Asian, and unsupported states covered.

- [ ] **Step 6: Commit the cart unit**

```powershell
git add app/cart/page.tsx components/store-provider.tsx app/globals.css tests/catalog-checkout.test.ts
git commit -m "feat: add Asia shipping destination selector"
```

### Task 5: Local verification and handoff

**Files:**
- Modify: `.env.local` only if local Stripe/Supabase keys are already available; never commit secrets.
- No source changes unless verification exposes a failing behavior.

- [ ] **Step 1: Run the complete automated checks**

Run `npm test`, `npm run lint`, and `npm run build` from the repository root.

Expected: all tests pass, lint has no errors, and the production build exits 0.

- [ ] **Step 2: Start the local app**

Run `npm run dev` and open `http://localhost:3000/cart`.

- [ ] **Step 3: Manually verify the local states**

Check a 1.5 kg lamp in Thailand (Free, PromptPay visible), Singapore (THB 2,000, card only), Japan (THB 2,800), India (THB 3,000), unsupported country (manual quote message), and four lamps over 5 kg (manual quote message). Confirm Stripe test Checkout shows the selected country and shipping amount when local environment variables are configured.

- [ ] **Step 4: Run the visual detector on changed UI**

Run `node C:\Users\uSeR\.codex\skills\impeccable\scripts\detect.mjs --json app/cart/page.tsx app/globals.css components/admin/product-editor.tsx` and resolve any new high-severity findings.

- [ ] **Step 5: Leave localhost running for review**

Report the local URL, test credentials/environment prerequisites, the placeholder rate assumptions, and any manual Supabase migration step required. Do not deploy to Vercel until the user reviews the localhost behavior.

## Self-review checklist

- The spec's Asia-only scope, weight/volume formula, 1.5 kg starting assumption, tier rates, unsupported/manual-quote path, Stripe country restriction, THB currency, payment-method split, metadata integrity, data model, admin editing, and verification cases are all covered above.
- No implementation step relies on a placeholder function name or unnamed file.
- Every task has a failing test, a focused command, a minimal implementation step, a passing command, and a commit boundary.
