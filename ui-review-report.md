# Likenoother UI review report

**Review date:** 14 September 2026  
**Scope:** Customer-facing homepage, shop, product detail, cart, checkout entry, responsive behavior, and keyboard overlays on the live site at https://www.likenoother.studio/.

## Executive assessment

The storefront is visually coherent and close to launch-ready from a UI perspective. The strongest parts are the first-viewport hierarchy, the product-first shopping flow, and the mobile adaptation. I found no P0 or P1 customer-facing blockers in this pass.

The remaining work is polish rather than a redesign: make the newsletter promise more explicit, and soften the brief blank/loading state that appears while catalogue and cart data or product media hydrate on a direct visit.

## What is working well

- **Clear first impression:** The homepage immediately communicates a point of view with “Printed slowly. Made to glow.”, a strong object image, and one primary collection action.
- **Consistent visual language:** Warm paper, ink typography, studio red, mustard, and teal are reused consistently across the homepage, collection, product, cart, and status surfaces.
- **Good responsive behavior:** At 1440px desktop and 390px mobile, the main routes stayed within the viewport with no horizontal overflow. The mobile header, product gallery, color controls, and cart content remain usable.
- **Purchase path is understandable:** Product detail exposes the image, product name, price, color choice, quantity, and Add to Bag action in the expected order. Cart exposes totals, delivery context, seller note, and Secure checkout.
- **Keyboard overlays are in good shape:** Menu and search move focus into the active surface, trap Tab focus, close with Escape, and return focus to the trigger.
- **Accessibility basics are present:** Product imagery has descriptive alt text, action labels are present for icon-only controls, and focus-visible styling is defined.

## Findings, ordered by priority

### [P2] Clarify the newsletter value proposition and action label

**Location:** `components/site-shell.tsx:137-138`

The footer currently says “Occasional news, objects and studio notes.” and the visible submit label is “Join”, while the accessible name says “Subscribe”. That leaves the visitor to infer what they are joining and creates a small mismatch between visible and assistive copy.

**Recommendation:** Use a more concrete promise, for example “New objects and studio notes from our Bangkok studio.”, and make the visible action “Subscribe”. Keep the success state (“You’re on the list.”) because it is clear and reassuring.

### [P2] Keep media and catalogue hydration from looking empty on direct entry

**Locations:** `app/cart/page.tsx:55-60`, `components/store-provider.tsx:16-17`, `components/product-card.tsx:42-43`, `app/shop/page.tsx:4`

On a direct visit, the shop can briefly show large neutral media placeholders and the cart can briefly show “Loading your bag…” before the real content appears. Product detail similarly presents a neutral gallery stage until the image set is ready. The final state is correct, but the first moment feels like a broken or incomplete page, especially on slower mobile connections.

**Recommendation:** Preserve the final media frame from the first paint with a low-quality image placeholder or a branded poster, and keep the skeleton dimensions identical to the final layout. For cart, keep the heading and summary shell stable while local storage hydrates; avoid making the whole purchase area feel empty. This is a perceived-performance improvement, not a checkout logic defect.

### [P3] Decide whether mobile catalogue cards should offer a compact add action

**Location:** `app/brand-ci.css:3606-3616`

At compact widths, quick-add and color navigation are intentionally hidden. This keeps the two-column browse grid clean, but it also forces a visitor to open the product detail page before adding an item.

**Recommendation:** Keep the current browse-first behavior if product education is the priority. If mobile conversion is the priority, add a single compact “Add” action beneath the price rather than restoring every desktop control.

## Verification matrix

| Surface | Desktop 1440px | Mobile 390px | Result |
| --- | ---: | ---: | --- |
| Homepage | Checked | Checked | Clear hierarchy, no overflow |
| Shop | Checked | Checked | Filters, search, and product grid usable after hydration |
| Product detail | Checked | Checked | Gallery, variant choice, quantity, and Add to Bag readable |
| Cart | Checked | Checked | Items, totals, note field, and Secure checkout readable |
| Menu/search overlays | Checked | Checked | Focus moves in, Tab is contained, Escape restores trigger focus |
| Browser console | Checked | Checked | No errors or warnings captured |

## Test results and residual risks

- `npm.cmd test`: **41 tests passed, 0 failed**.
- `npm.cmd run lint`: **0 errors, 4 existing warnings**, all for raw `<img>` usage in admin-only surfaces (`app/admin/products/page.tsx` and `components/admin/product-editor.tsx`).
- The live checkout button was not submitted during review because that would create a real payment-side effect. Stripe credentials, webhook delivery, and production payment confirmation should still be verified with a controlled test order before launch.
- The test suite logged the existing catalog fallback timeout path. The fallback is intentional, but production monitoring should alert if the catalog repeatedly serves fallback data or if Supabase latency delays first paint.
- Newsletter submission was not sent during this UI review; verify the production endpoint and success/error copy separately.

## Recommended next sequence

1. Clarify the newsletter helper copy and visible CTA.
2. Add stable image placeholders for shop/product media and preserve the cart shell during hydration.
3. Run one controlled Stripe test payment and confirm the webhook/order state end to end.
4. Re-run the same desktop/mobile review after the next deployment.
