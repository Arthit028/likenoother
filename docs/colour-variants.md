# Colour photos in the product editor

1. Open Admin → Products and edit a product.
2. Under **Colours and photos**, add or edit the colour name, swatch, SKU, THB price and availability.
3. Upload photos inside that colour. The first photo becomes its hero. Use the arrows or drag within the group to reorder.
4. Existing unlinked images appear under **Shared photos**. Use **Photo belongs to** to assign each one to its colour. Leave dimensions, packaging and other general images shared if they apply to every colour.
5. Add meaningful photo descriptions (alt text).
6. Save draft, preview every colour, then publish. On a published product, Save draft unpublishes it until you publish again; Preview saved product shows the saved version, not unsaved edits.

The customer sees the selected colour's gallery followed by shared images. If a colour has no photos, only shared images appear. Photos assigned to other colours are never substituted.

Deleting a photo or removing a colour in the editor is staged until saving. Removing a colour moves its photos into Shared photos so they are not silently discarded. Duplicating a saved product preserves its colour/photo relationships under new IDs.

Made-to-order lead times and enabled/disabled availability remain unchanged; no stock-count system is added. Advanced options and layered previews are preserved in collapsed sections.

## Checkout safeguards

- Cart lines carry stable variant IDs, so changing a colour name does not change its identity.
- Storefront labels normalize common catalog spelling and casing issues for shoppers while preserving the original variant keys and IDs.
- Old name-only cart lines are accepted only when they identify one enabled variant.
- Checkout always verifies the published product, enabled variant, SKU, options and THB price against the database. It never uses the static demo catalog or the storefront cache.
- A database outage blocks checkout with a retry message. Order snapshot failures also block the payment redirect.
- Card information stays with Stripe. No customer account is required.

## Release checks

No database migration is required. Run tests, lint and the production build before deployment. After deployment, test a saved draft with at least two colours, two photos per colour and one shared photo. Check mobile/desktop galleries, quick add, cart and a Stripe sandbox checkout. Automated tests use mocked persistence and do not modify production products or charge cards.
