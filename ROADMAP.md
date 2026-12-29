# Feature backlog status

The 50-item backlog split into what this branch ships and what is deliberately
deferred. Nothing is dropped silently: every deferred item names what is
blocking it, so the shop can decide which blocker to clear next.

## Shipped in this branch

| Area          | Feature                                 | How it works                                                                                                                                                                                                                                                               |
| ------------- | --------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Catalogue     | Structured spec filters                 | Processor family, screen size, graphics, memory and brand filters are built from real columns (`processor`, `screen_inches`, `graphics`, `storage_gb`) that were backfilled from the free-text spec column. Filters only appear when at least one laptop can satisfy them. |
| Catalogue     | Multi-select brand filter               | Checkbox list in the refine bar; matches any selected brand.                                                                                                                                                                                                               |
| Catalogue     | Laptop comparison                       | Up to three laptops in a sticky tray plus a side-by-side table (`CompareTable`). Selection is remembered in `localStorage`.                                                                                                                                                |
| Catalogue     | Autocomplete                            | Header combobox with keyboard navigation (↑ ↓ Enter Esc) over ranked matches.                                                                                                                                                                                              |
| Catalogue     | Typo-tolerant search                    | `src/lib/search.js`: per-token edit distance (2 edits at 6+ letters, 1 at 4–5, none below) with AND semantics, so "thinkpd t14" works and "usb mousr" does not match unrelated products.                                                                                   |
| Catalogue     | Sort by rating / popularity             | "Best rated" and "Most popular" sorts use aggregate review and sales counts.                                                                                                                                                                                               |
| Catalogue     | Low-stock badges                        | Shown only for a positive stock figure of three or fewer.                                                                                                                                                                                                                  |
| Catalogue     | Star ratings on cards and product pages | Averages come from `ik_product_stats()`.                                                                                                                                                                                                                                   |
| Reviews       | Verified buyer badge                    | `ik_reviews.verified` is set by trigger only when the reviewer's own order contains that product.                                                                                                                                                                          |
| Reviews       | Photo reviews                           | Buyers may attach an **https link** to a photo they already host (no bucket needed). Links are validated by a CHECK constraint and by `ik_review_guard`.                                                                                                                   |
| Reviews       | Average rating summary                  | The review list shows the count and mean of approved reviews.                                                                                                                                                                                                              |
| Checkout      | Delivery fee from the pin               | `ik_delivery_quote()` computes straight-line distance from the shop and returns the fee tier (≤5 km ₨150, ≤15 km ₨250, ≤30 km ₨400, further ₨600).                                                                                                                         |
| Checkout      | Delivery ETA                            | Two business days, skipping Sundays, computed in `ik_add_business_days()`.                                                                                                                                                                                                 |
| Checkout      | Fee and total stored on the order       | `ik_orders.delivery_fee`, `distance_km` and `eta`; `ik_place_order()` recomputes them server-side.                                                                                                                                                                         |
| Orders        | Customer cancellation                   | `ik_cancel_order()` is owner-only and allowed while the status is Pending, Confirmed or Inspected; stock is released by the existing trigger.                                                                                                                              |
| Product page  | Warranty and returns summary            | Plain-language summary linking to `/return-policy.html`. Terms still come from the invoice, because the policy page does not fix a warranty period.                                                                                                                        |
| Admin         | Editable spec fields                    | `ProductEditor` can now fill processor, screen size, graphics and SSD size, which is what makes the storage filter appear.                                                                                                                                                 |
| Performance   | Route-level code splitting              | `AdminShell`, `Checkout`, `Account` and `RepairFinder` load on demand; the main bundle no longer contains leaflet.                                                                                                                                                         |
| Accessibility | Keyboard and screen-reader pass         | Skip link, visible focus rings, reduced-motion support, labelled gallery thumbnails and photos, labelled search combobox, `aria-pressed` compare toggles.                                                                                                                  |

## Deferred

### Needs a business or policy decision

| Feature                     | Blocker                                                                                                                                                                                         |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Coupons and discount codes  | Needs the shop to choose discount rules (percentage vs fixed, stacking, expiry) and an admin screen to issue codes. A half-built coupon engine that the shop cannot control is worse than none. |
| Product bundles             | Bundled pricing changes the margin on two products at once; needs an explicit discount rule from the shop.                                                                                      |
| Loyalty or points scheme    | Needs earning and redemption rules plus a liability policy.                                                                                                                                     |
| Staff roles and permissions | The admin currently trusts `app_metadata.ik_role`. Per-role scopes (inventory vs orders vs prices) need a permission matrix the shop signs off on.                                              |
| Bulk price updates          | Needs a pricing policy (rounding, currency, whether wholesale prices move too) before a bulk editor is safe.                                                                                    |
| Saved addresses             | Checkout already remembers the last address locally; server-side address books need a retention policy.                                                                                         |
| Notification preferences    | Needs a decision on which channels the shop will actually staff.                                                                                                                                |

### Needs credentials, accounts or infrastructure

| Feature                                | Blocker                                                                                  |
| -------------------------------------- | ---------------------------------------------------------------------------------------- |
| JazzCash / Easypaisa merchant payments | Requires merchant API credentials and a settlement agreement.                            |
| OTP / SMS / WhatsApp verification      | Requires a third-party messaging account (Twilio, WhatsApp Business API) and its budget. |
| Payment proof upload                   | Needs an object-storage bucket plus a retention policy for financial documents.          |
| Review photo **uploads**               | Same storage requirement; photo links are supported in the meantime.                     |
| Newsletter                             | Needs an email provider and a consent/opt-out process.                                   |
| Error monitoring (Sentry)              | Needs a Sentry project and DSN.                                                          |
| CDN in front of the API                | A hosting configuration change, tracked outside this repo.                               |
| PWA / offline support                  | Needs a caching strategy and a decision on stale pricing.                                |
| Backups and restore drills             | Supabase plan and operations task, not application code.                                 |
| Barcode scanning                       | Needs scanner hardware and a barcode source for stock items.                             |

### Needs content or data the project does not have

| Feature                         | Blocker                                                                                                                                                                                                                                        |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Storage filter**              | `storage_gb` is empty on every product because the catalogue stores "512GB" only inside the `model` label, not as a reliable structured field. The filter stays hidden rather than guessing; fill SSD size in the admin editor and it appears. |
| Review keyword filter           | Needs a moderation vocabulary and enough approved reviews to be useful.                                                                                                                                                                        |
| Product Q&A                     | Needs a moderation policy and a staff owner for answers.                                                                                                                                                                                       |
| Buying guides and landing pages | Needs written content from the shop.                                                                                                                                                                                                           |
| Urdu localisation               | Needs translated copy; a machine translation of prices and warranty terms would be misleading.                                                                                                                                                 |
| Spec-sheet PDF download         | Needs a layout decision and a PDF pipeline.                                                                                                                                                                                                    |
| Change log UI                   | Partial: `ik_log` already records activity, but a readable history view needs field-level diffs that the current trigger does not capture.                                                                                                     |
| Per-shop inventory              | Currently one stock figure per product; two branches would need a stock table keyed by shop.                                                                                                                                                   |
| Phone-number login              | Depends on the SMS/OTP provider above.                                                                                                                                                                                                         |
| Saved carts                     | A convenience feature; needs a decision on cross-device sync.                                                                                                                                                                                  |

## Verification

- `npm test` — 69 tests, including typo search, facet filtering, comparison
  rows, delivery-date formatting, the comparison tray and a full App render.
- `npm run lint`, `npm run build`.
- Live database probes: backfill results, `ik_delivery_quote()` at four
  distances, order cancellation as the owner, `ik_product_stats()` as an
  anonymous visitor, and a verified-buyer review (still `approved = false`).
