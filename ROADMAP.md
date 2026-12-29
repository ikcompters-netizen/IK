# Backlog registry

Every feature from the 50-item list, numbered, with its current status. The
list arrived as one unordered backlog, so this file is the single source of
truth for what is built and what is deliberately not built yet. If an item is
missing or worded differently from your list, say so and it gets added here
before anything else.

Status key: **Done** (built), **Existed** (already in the site before this
work, kept working), **Partial** (a safe part is live, the rest is blocked),
**Deferred** (not built, with the blocker named).

## Catalogue and search

| #   | Feature                                 | Status   | Notes                                                                                                                                                |
| --- | --------------------------------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Filter by processor (Core i5/i7, Ryzen) | Done     | Family derived from the real `processor` column and the spec text                                                                                    |
| 2   | Filter by RAM (8/16 GB)                 | Done     | Only the two options the shop actually sells                                                                                                         |
| 3   | Filter by screen size                   | Done     | 13–14″, 15–16″, 17″+ buckets from `screen_inches` / spec text                                                                                        |
| 4   | Filter by graphics (RTX / integrated)   | Done     | `graphics` column, falling back to the spec text                                                                                                     |
| 5   | Multi-select brand filter               | Done     | Checkbox list, matches any selected brand                                                                                                            |
| 6   | Price range filter                      | Done     | Min/max inputs alongside the existing budget links                                                                                                   |
| 7   | Sort by newest                          | Done     | Product id descending                                                                                                                                |
| 8   | Sort by best rated                      | Done     | Uses aggregate review averages                                                                                                                       |
| 9   | Sort by most popular / best-selling     | Done     | Uses aggregate sold counts from `ik_product_stats()`                                                                                                 |
| 10  | Low-stock badges                        | Done     | Only for a positive stock figure of 1–3                                                                                                              |
| 11  | Star ratings on product cards           | Done     | Average plus review count, with a screen-reader label                                                                                                |
| 12  | Side-by-side comparison                 | Done     | Up to three laptops, sticky tray plus spec table                                                                                                     |
| 13  | Search autocomplete                     | Done     | Keyboard navigable combobox in the header                                                                                                            |
| 14  | Typo-tolerant search                    | Done     | Per-token edit distance, AND semantics                                                                                                               |
| 15  | SSD / storage filter                    | Deferred | **No data.** The catalogue has no structured SSD size; the filter stays hidden instead of guessing. Fill SSD size in the admin editor and it appears |

## Merchandising

| #   | Feature                    | Status   | Notes                                                                                 |
| --- | -------------------------- | -------- | ------------------------------------------------------------------------------------- |
| 16  | Wishlist                   | Existed  | Heart toggle, stored locally per browser                                              |
| 17  | Recently viewed products   | Existed  | Kept, shown under the catalogue                                                       |
| 18  | Related / similar products | Existed  | Kept, nearest price                                                                   |
| 19  | Saved carts across devices | Done     | `ik_carts`, one row per buyer, merged on sign-in: the local cart wins when both exist |
| 20  | Product bundles            | Deferred | Still needs an explicit bundle discount rule from the shop                            |

## Checkout and delivery

| #   | Feature                             | Status   | Notes                                                                                                                                                                                   |
| --- | ----------------------------------- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 21  | Delivery fee by distance            | Done     | Server-side tiers: ≤5 km ₨150, ≤15 km ₨250, ≤30 km ₨400, further ₨600                                                                                                                   |
| 22  | Delivery ETA                        | Done     | Two business days, Sundays skipped, computed in the database                                                                                                                            |
| 23  | Order tracking                      | Existed  | Kept, with invoice and warranty fields                                                                                                                                                  |
| 24  | Customer order cancellation         | Done     | Owner-only, while Pending / Confirmed / Inspected                                                                                                                                       |
| 25  | Coupons and discount codes          | Done     | `ik_coupons` plus an admin screen. The shop sets percentage or fixed, minimum order, an optional cap, expiry and a usage limit. One code per order, no stacking, re-derived server-side |
| 26  | JazzCash / Easypaisa online payment | Deferred | Needs merchant API credentials and a settlement agreement                                                                                                                               |
| 27  | Payment proof upload                | Deferred | Needs an object-storage bucket and a retention policy for financial documents                                                                                                           |
| 28  | Saved addresses                     | Done     | `ik_addresses` per buyer, offered as a picker at checkout and removable in the account page                                                                                             |
| 29  | OTP / SMS / WhatsApp verification   | Deferred | Needs a third-party messaging account and its budget                                                                                                                                    |
| 30  | Invoice / receipt PDF               | Existed  | Kept — the printable invoice now also shows the delivery fee, distance, ETA and the paid total                                                                                          |

## Accounts

| #   | Feature                     | Status   | Notes                                                           |
| --- | --------------------------- | -------- | --------------------------------------------------------------- |
| 31  | Email accounts and sign-in  | Existed  | Kept, with Turnstile and Postgres rate limiting                 |
| 32  | Phone-number login          | Deferred | Depends on the SMS/OTP provider above                           |
| 33  | Order history               | Existed  | Kept, cancellable while pre-dispatch                            |
| 34  | Dealer / wholesale accounts | Existed  | Kept, trade prices visible only after approval                  |
| 35  | Notification preferences    | Deferred | Needs a decision on which channels the shop will actually staff |
| 36  | Loyalty / points scheme     | Deferred | Needs earning and redemption rules plus a liability policy      |

## Reviews

| #   | Feature               | Status  | Notes                                                                                                |
| --- | --------------------- | ------- | ---------------------------------------------------------------------------------------------------- |
| 37  | Customer reviews      | Existed | Kept                                                                                                 |
| 38  | Review moderation     | Existed | Kept, approval is staff-only, forced by trigger                                                      |
| 39  | Verified-buyer badge  | Done    | Set by trigger only when the reviewer's own order contains that product                              |
| 40  | Photo reviews         | Done    | https photo links, validated by CHECK and trigger. Direct uploads need a bucket (see #27)            |
| 41  | Review keyword filter | Done    | Filters the approved reviews already on the page; no server query, so no new data is exposed         |
| 42  | Product Q&A           | Done    | `ik_questions`: anyone may ask, nothing publishes until staff answer and approve it (trigger-forced) |

## Admin

| #   | Feature                     | Status   | Notes                                                                          |
| --- | --------------------------- | -------- | ------------------------------------------------------------------------------ |
| 43  | Inventory editing           | Existed  | Kept, including image upload                                                   |
| 44  | Structured spec fields      | Done     | Processor, screen, graphics, SSD size now editable — unlocks #15               |
| 45  | Change log / audit view     | Partial  | `ik_log` already records activity; a readable field-level diff view is missing |
| 46  | Bulk price update           | Deferred | Needs a pricing policy (rounding, wholesale prices) before a bulk editor       |
| 47  | Staff roles and permissions | Deferred | Needs a permission matrix the shop signs off on                                |
| 48  | Per-shop inventory          | Deferred | One stock figure today; two branches need a stock table keyed by shop          |
| 49  | Backups and restore drills  | Deferred | Supabase plan and operations task, not application code                        |
| 50  | Barcode / scanner stock     | Deferred | Needs scanner hardware and a barcode source for each unit                      |

## Marketing, SEO and content

| #   | Feature                         | Status   | Notes                                                                             |
| --- | ------------------------------- | -------- | --------------------------------------------------------------------------------- |
| 51  | Sitemap and structured data     | Existed  | Kept (`api/sitemap.mjs`, JSON-LD on product pages)                                |
| 52  | Buying guides / blog            | Done     | Three static guides under `/guides/` with canonical URLs and sitemap entries      |
| 53  | City and category landing pages | Deferred | Needs content and a canonical-URL plan                                            |
| 54  | Urdu localisation               | Deferred | Needs translated copy; machine-translated prices and warranty terms would mislead |
| 55  | Newsletter signup               | Deferred | Needs an email provider plus a consent and opt-out process                        |

## Performance, reliability and access

| #   | Feature                    | Status   | Notes                                                                                                                      |
| --- | -------------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------- |
| 56  | Route-level code splitting | Done     | Admin, checkout, account and repair finder load on demand                                                                  |
| 57  | Image optimisation (WebP)  | Existed  | Done in the previous pass: 7.6 MB → 4.3 MB                                                                                 |
| 58  | Lazy image loading         | Done     | `loading="lazy"` on cards, galleries and review photos                                                                     |
| 59  | Accessibility pass         | Done     | Skip link, focus rings, reduced motion, labelled controls                                                                  |
| 60  | CDN in front of the API    | Deferred | Hosting configuration, tracked outside this repository                                                                     |
| 61  | Error monitoring (Sentry)  | Deferred | Needs a Sentry project and DSN                                                                                             |
| 62  | PWA / offline support      | Done     | Manifest, icons and a service worker that caches only the app shell; prices, stock and orders always come from the network |

## How the work was split

- **Built on this branch:** items 1–14, 19, 21, 22, 24, 25, 28, 39–42, 44, 52,
  56, 58, 59, 62 (plus the security and cleanup pass merged in #21).
- **Already in the site, kept working:** 16–18, 23, 30, 31, 33, 34, 37, 38,
  43, 51, 57.
- **Everything else** is deferred for exactly one of three reasons: a shop
  policy decision, a third-party account or credential, or data/content the
  project does not have. None of them are waiting on engineering time alone.

## Coupon defaults chosen in code

The coupon engine needs no further decision to be safe, and the shop can change
every rule from the admin screen:

- One code per order; codes do not stack.
- A percentage code is capped by its own `max_discount` when one is set, and can
  never exceed the item subtotal.
- `min_subtotal`, `expires_at` and `usage_limit` are optional; leaving them
  blank means no minimum, no expiry and unlimited uses.
- `used_count` only increments when an order is actually created.
- Delivery fees are never discounted, and the customer cannot alter the code's
  effect from the browser: `ik_place_order()` re-derives the discount inside the
  order transaction and locks the coupon row.

## Verification

- `npm test` — 69 tests across 10 files (typo search, facets, comparison rows,
  date formatting, tray behaviour, a full App render).
- `npm run lint` — 0 errors; `npm run build` — succeeds with split chunks.
- Live database probes: spec backfill, `ik_delivery_quote()` at four distances,
  owner cancellation, `ik_product_stats()` as an anonymous visitor, and a
  verified-buyer review still stored `approved = false`.
