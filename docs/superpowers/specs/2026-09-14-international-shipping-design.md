# International shipping in THB

## Goal

Allow customers in selected Asian destinations to complete checkout while keeping product prices and settlement in Thai baht (THB). Thailand remains free shipping; overseas orders receive a destination- and package-size-based shipping charge before the Stripe-hosted checkout session is created.

## Scope

- Add a shipping-destination country selector to `/cart`.
- Collect packed weight and package dimensions for each shippable product/variant.
- Resolve a country to a server-owned Asian shipping zone and calculate a per-order THB rate from billable weight.
- Pass the resolved rate to Stripe Checkout as a shipping option.
- Restrict the Stripe address form to the selected country.
- Keep THB as the checkout currency and do not enable Adaptive Pricing.
- Use card payments for overseas destinations; retain card + PromptPay for Thailand.
- Persist the destination country, shipping amount, and final Stripe amount on the order.
- Show an explicit overseas customs/duties notice.

This phase does not integrate a carrier API, collect foreign currencies, or calculate destination taxes/duties. Rates and package data are deliberately editable placeholders until real carrier quotes are available.

## Shipping configuration

### Package and billable-weight rules

The admin records packed (not bare product) values per variant:

- actual weight in kilograms;
- package length, width, and height in centimetres.

For each order, calculate:

```
actualKg = sum(item.quantity * item.weightKg)
volumetricKg = sum(item.quantity * lengthCm * widthCm * heightCm / 5000)
billableKg = max(actualKg, volumetricKg)
```

Round billable weight up to the next 0.5 kg. The divisor `5000` is a single server-side setting and can be changed when the chosen carrier specifies another divisor. Missing or invalid package data must block overseas checkout with a clear admin/data-quality error rather than silently undercharging.

Initial Asian rates are conservative placeholders, charged once per order:

| Zone | Up to 1 kg | Up to 3 kg | Up to 5 kg | Example countries |
| --- | ---: | ---: | ---: | --- |
| Thailand | THB 0 | — | — | TH |
| Southeast Asia | THB 1,200 | THB 2,000 | THB 3,000 | SG, MY, ID, VN, PH, KH, LA, BN, MM, TL |
| East Asia | THB 1,800 | THB 2,800 | THB 4,000 | JP, KR, HK, TW, CN, MO |
| South Asia | THB 2,000 | THB 3,000 | THB 4,500 | IN, BD, LK, NP, PK |

Orders above 5 kg, or countries outside the configured Asian list, are not offered automatically in this phase and should receive a clear manual-quote message rather than an invented rate. Rates live in one server-side module so they can be changed without trusting browser input; a later phase can move them into an admin-editable Supabase table or carrier API.

## Checkout flow

1. `/cart` renders a required country selector. Thailand is initially selected so the existing domestic flow remains familiar, but the shipping line clearly updates when another Asian country is chosen. The UI shows the calculated billable weight only when it helps explain the rate, not as a replacement for the final shipping amount.
2. The browser sends the country code with the existing checkout request. It never sends a fee that the server trusts.
3. The checkout route validates the country and package data against the server-owned Asian zone/rate map, calculates the THB amount, and creates a Stripe Checkout Session with:
   - `shipping_address_collection.allowed_countries: [countryCode]`
   - one `shipping_options` fixed-amount rate in THB
   - `payment_method_types: ['card']` for non-TH destinations and `['card', 'promptpay']` for TH
   - the existing promotion-code support
   - expected country, zone, and shipping amount in server-written session metadata
4. Stripe collects the full address, displays the selected shipping charge, and prevents changing the country to a different zone during that session.
5. The webhook reads the collected shipping address from Stripe's `shipping_details` field, compares its country with the server-written metadata, and stores the final shipping country/rate and Stripe `amount_total`, so discounts and shipping are reflected in confirmation emails and admin order totals.

## Data model

The admin product/variant record needs explicit packed-shipping fields such as `shipping_weight_kg`, `package_length_cm`, `package_width_cm`, and `package_height_cm`. The existing `orders.shipping_address` JSON remains the source for the full address. Add explicit `shipping_country`, `shipping_zone`, `shipping_billable_weight_kg`, and `shipping_amount` fields (or an equivalent typed snapshot) so admin views, email templates, refunds, and future analytics do not have to infer shipping from free-form JSON. The `currency` remains `thb`.

## Error handling and safety

- Reject missing, malformed, or unsupported country codes before creating a Stripe session.
- Recompute the zone and fee on every checkout request; ignore any client-provided fee.
- If the webhook country differs from the stored country, preserve the paid session, add an internal shipping-mismatch note/flag, and hold the order for manual review rather than silently changing the rate.
- Show that import duties, customs charges, and destination taxes are not included for overseas orders.
- Keep the current idempotent Stripe event handling and refund workflow.

## Verification

- Unit tests cover every zone mapping, Thailand free shipping, unsupported countries, and fixed-rate amounts.
- Unit tests cover actual-vs-volumetric weight, quantity aggregation, 0.5 kg rounding, missing package data, each Asian weight tier, and the >5 kg manual-quote threshold.
- Checkout-session tests assert the selected country, shipping option, currency, and payment methods.
- Webhook tests assert final `amount_total` and shipping metadata are persisted.
- Run the full test suite, lint, and production build before deployment.
- Manually test at least Thailand, Singapore, Japan, India, an unsupported country, and an order over 5 kg in Stripe test mode.

## Future extensions

- Move zone/rate configuration into an authenticated admin settings table.
- Replace placeholder weight tiers with live DHL/FedEx rates or an admin-managed rate table.
- Enable Stripe Adaptive Pricing only after deciding how localized amounts should appear in the bag, orders, emails, and refunds.
- Add destination-specific tax and customs workflows with professional tax advice.
