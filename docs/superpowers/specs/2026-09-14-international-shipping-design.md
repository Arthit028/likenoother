# International shipping in THB

## Goal

Allow customers outside Thailand to complete checkout while keeping product prices and settlement in Thai baht (THB). Thailand remains free shipping; overseas orders receive a destination-based shipping charge before the Stripe-hosted checkout session is created.

## Scope

- Add a shipping-destination country selector to `/cart`.
- Resolve a country to a server-owned shipping zone and fixed per-order THB rate.
- Pass the resolved rate to Stripe Checkout as a shipping option.
- Restrict the Stripe address form to the selected country.
- Keep THB as the checkout currency and do not enable Adaptive Pricing.
- Use card payments for overseas destinations; retain card + PromptPay for Thailand.
- Persist the destination country, shipping amount, and final Stripe amount on the order.
- Show an explicit overseas customs/duties notice.

This phase does not integrate a carrier API, calculate weight/dimensions, collect foreign currencies, or calculate destination taxes/duties.

## Shipping configuration

Initial fixed rates are conservative placeholders, charged once per order:

| Zone | Initial rate | Example countries |
| --- | ---: | --- |
| Thailand | THB 0 | TH |
| Southeast Asia | THB 1,800 | SG, MY, ID, VN, PH, KH, LA, BN |
| East Asia | THB 2,800 | JP, KR, HK, TW, CN |
| Australia / New Zealand | THB 3,500 | AU, NZ |
| Europe / UK | THB 5,000 | EU/EEA countries, GB, CH, NO |
| North America | THB 5,500 | US, CA, MX |

Countries outside the configured list are not offered in this phase and should receive a clear manual-quote message rather than an invented rate. Rates live in one server-side module so they can be changed without trusting browser input; a later phase can move them into an admin-editable Supabase table.

## Checkout flow

1. `/cart` renders a required country selector. Thailand is initially selected so the existing domestic flow remains familiar, but the shipping line clearly updates when another country is chosen.
2. The browser sends the country code with the existing checkout request. It never sends a fee that the server trusts.
3. The checkout route validates the country against the server-owned zone map, selects the THB amount, and creates a Stripe Checkout Session with:
   - `shipping_address_collection.allowed_countries: [countryCode]`
   - one `shipping_options` fixed-amount rate in THB
   - `payment_method_types: ['card']` for non-TH destinations and `['card', 'promptpay']` for TH
   - the existing promotion-code support
   - expected country, zone, and shipping amount in server-written session metadata
4. Stripe collects the full address, displays the selected shipping charge, and prevents changing the country to a different zone during that session.
5. The webhook reads the collected shipping address from Stripe's `shipping_details` field, compares its country with the server-written metadata, and stores the final shipping country/rate and Stripe `amount_total`, so discounts and shipping are reflected in confirmation emails and admin order totals.

## Data model

The existing `orders.shipping_address` JSON remains the source for the full address. Add explicit `shipping_country` and `shipping_amount` fields (or an equivalent typed snapshot) so admin views, email templates, refunds, and future analytics do not have to infer shipping from free-form JSON. The `currency` remains `thb`.

## Error handling and safety

- Reject missing, malformed, or unsupported country codes before creating a Stripe session.
- Recompute the zone and fee on every checkout request; ignore any client-provided fee.
- If the webhook country differs from the stored country, preserve the paid session, add an internal shipping-mismatch note/flag, and hold the order for manual review rather than silently changing the rate.
- Show that import duties, customs charges, and destination taxes are not included for overseas orders.
- Keep the current idempotent Stripe event handling and refund workflow.

## Verification

- Unit tests cover every zone mapping, Thailand free shipping, unsupported countries, and fixed-rate amounts.
- Checkout-session tests assert the selected country, shipping option, currency, and payment methods.
- Webhook tests assert final `amount_total` and shipping metadata are persisted.
- Run the full test suite, lint, and production build before deployment.
- Manually test at least Thailand, Singapore, Germany, and United States in Stripe test mode.

## Future extensions

- Move zone/rate configuration into an authenticated admin settings table.
- Add per-item/weight tiers or live DHL/FedEx rates.
- Enable Stripe Adaptive Pricing only after deciding how localized amounts should appear in the bag, orders, emails, and refunds.
- Add destination-specific tax and customs workflows with professional tax advice.
