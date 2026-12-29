# IK Laptops

Storefront, checkout and shop admin for **IK Computers**, Lahore. New and used
laptops, chargers, cables, mice and keyboards, priced in PKR, with WhatsApp
enquiries alongside a small online order flow.

Live site: [www.iklaptops.com](https://www.iklaptops.com)

## Stack

| Layer    | Choice                                                            |
| -------- | ----------------------------------------------------------------- |
| Frontend | React 19, Vite, plain CSS, `lucide-react` icons, Leaflet maps     |
| Data     | Supabase (Postgres, RLS, storage) called with the publishable key |
| Hosting  | Vercel (static build + one serverless function for the sitemap)   |
| Tooling  | Vitest, ESLint 9 (flat config), Prettier                          |

## Getting started

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build into dist/
npm run preview    # serve the production build
```

The catalogue is read from the live Supabase project, so no local database is
needed to work on the UI. Writes (checkout, reviews, admin) need the migrations
in `supabase/migrations` applied — see below.

## Project layout

```
src/
  main.jsx              entry point, picks storefront or admin
  App.jsx               storefront shell: cart, wishlist, routing, filters
  pages/
    Storefront.jsx      catalogue grids, collections, empty states
    Product.jsx         product page: gallery, memory options, reviews
    Checkout.jsx        delivery pin map, order form, order summary
    Home.jsx            landing sections, comparison picker, footer
    Account.jsx         customer portal, invoices, service requests
    Experience.jsx      contact block and customer reviews
    RepairFinder.jsx    charger / RAM / SSD compatibility lookup
  components/
    Header, Nav, TopBar, MobileBar, SiteModal, BrandStrip
    ProductCard, RefineBar, RecentViews, Accessories, Chargers
    Turnstile            optional Cloudflare captcha widget
  admin/
    AdminShell.jsx      auth, layout, data loading
    Overview, Inventory, ProductEditor, OrderList, Customers, Reviews, Settings
  lib/
    supabase.js         browser client (publishable key only)
    catalog.js          table constants, allowed product columns, categories
    products.js         variants, cart keys, memory labels, photo mapping
    money.js            PKR formatting and order totals
    useCatalog.js       published catalogue loader
    turnstile.js        captcha configuration and verification call
    maps.js             map tile configuration
supabase/
  migrations/           every policy, trigger and function, in order
  functions/turnstile-verify/  captcha verification edge function
api/sitemap.mjs         Vercel function that builds sitemap.xml
```

## Environment variables

Everything is optional; copy `.env.example` to `.env` and fill in what you need.

| Variable                    | Where        | Purpose                                 |
| --------------------------- | ------------ | --------------------------------------- |
| `VITE_TURNSTILE_SITE_KEY`   | build        | Turns on the captcha on public forms    |
| `VITE_MAP_TILE_URL`         | build        | Map provider template (defaults to OSM) |
| `VITE_MAP_TILE_ATTRIBUTION` | build        | Required attribution for that provider  |
| `TURNSTILE_SECRET`          | Supabase     | Secret used by the edge function        |
| `GOOGLE_SITE_VERIFICATION`  | Vercel build | Adds the Search Console meta tag        |

## Database and security rules

The browser only ever holds the **publishable (anon) key**. All protection is in
Postgres and is committed here, so the live project can be rebuilt from the repo
and reviewed in pull requests.

```bash
supabase db push          # apply supabase/migrations to the linked project
```

| Table / function      | Rule                                                              |
| --------------------- | ----------------------------------------------------------------- |
| `ik_products` (read)  | Only `published` rows; only the public column list                |
| `ik_products` (write) | Admin JWT claim only                                              |
| `ik_orders` (read)    | The buyer, or an admin                                            |
| `ik_orders` (write)   | **No direct inserts.** `ik_place_order()` is the only entry point |
| `ik_reviews` (read)   | Approved reviews only                                             |
| `ik_reviews` (insert) | Always stored `approved = false` by trigger                       |
| `ik_requests`         | Owner reads; inserts forced to `Pending` with no reply            |
| `ik_management`       | Announcement banner public; wholesale prices trade buyers only    |
| `ik_throttle`         | No client access; used by the rate-limit function                 |
| `ik_product_stats()`  | Aggregate rating and sales counts only; no customer data          |
| `ik_delivery_quote()` | Returns distance, fee and ETA for a pin; public                   |
| `ik_cancel_order()`   | The buyer only, and only before dispatch                          |

How the important pieces fit together:

- **Prices are never taken from the browser.** Checkout sends `{id, ram, qty}`
  to `ik_place_order()`, which reads `price` / `price16` from `ik_products`,
  checks stock, and returns the order reference.
- **Order ids come from the database**, not from `crypto.randomUUID()` in the
  form, so a client cannot choose a reference either.
- **Delivery is priced server-side.** The checkout previews it through
  `ik_delivery_quote()`, but `ik_place_order()` recomputes the distance, fee and
  ETA before writing the order, so a tampered browser cannot choose its own
  delivery price or date.
- **Coupons are enforced twice.** Checkout previews a code through
  `ik_coupon_preview()`, and `ik_place_order()` re-derives the discount inside
  the order transaction with the coupon row locked, so a tampered request cannot
  invent a discount or beat a usage limit.
- **A question cannot publish itself.** `ik_question_guard` clears the answer,
  the answering staff name and the approval flag on every insert; only an admin
  update can set them.
- **Spec filters use real data.** `processor`, `screen_inches`, `graphics` and
  `storage_gb` were backfilled from the spec text; a filter is hidden when no
  product can satisfy it (storage today), rather than inventing values.
- **Reviews cannot approve themselves.** `ik_review_guard` forces
  `approved = false` and clamps the rating on every insert.
- **Column privileges match `PRODUCT_COLUMNS`.** `src/lib/catalog.test.js`
  fails if the client asks for a column the anon role may not read. Add a cost
  or supplier column and it stays private until someone grants it deliberately.
- **Rate limiting is always on.** `ik_throttle()` allows 15 orders per hour,
  6 reviews per hour and 10 service requests per day per connection, keyed by a
  hash of the forwarding headers. Raw IPs are not stored.
- **Captcha is optional.** Set the Turnstile site key and secret, and deploy
  `turnstile-verify`; until then the rate limiter is the only backstop:

  ```bash
  supabase functions deploy turnstile-verify --no-verify-jwt
  supabase secrets set TURNSTILE_SECRET=0x...
  ```

### Making someone an administrator

Staff accounts are normal Supabase users whose JWT carries
`app_metadata.ik_role = "admin"`. `app_metadata` can only be set from the
Supabase dashboard or a service-role key, never by the user themselves:

```sql
update auth.users
set raw_app_meta_data = raw_app_meta_data || '{"ik_role":"admin"}'
where email = 'someone@example.com';
```

## Guides and offline shell

Three static buying guides live in `public/guides/` (linked from the footer and
listed in the sitemap). The app also ships a manifest and `public/sw.js`: the
service worker caches only the app shell, never the catalogue API, so a cached
page cannot show a stale price or stock figure.

## Admin

`/admin` (also `#/admin`) opens the shop dashboard: overview, inventory with CSV
import, orders and fulfilment, customers, review moderation, account security
and the operations tab (expenses, purchase costs, wholesale list, service
requests). Sign-in uses Supabase email + password and rejects any account
without the admin claim.

## Checks

```bash
npm run lint      # ESLint, flat config
npm test          # Vitest unit tests
npm run build     # production build
```

## Deploying

1. Push to `main`; Vercel builds `dist/` with `vite build`.
2. `api/sitemap.mjs` is served at `/sitemap.xml` through `vercel.json`; the
   static copy in `public/` is removed during Vercel builds.
3. `/admin`, `/laptops/:slug` and `/accessories/:slug` rewrite to `index.html`,
   and `/admin` is marked `noindex`.
4. Apply any new `supabase/migrations` before shipping code that depends on them.

## Images

Product photos are WebP. Large JPEG/PNG uploads can be converted with:

```bash
npm run images:optimise             # writes .webp alongside each large image
npm run images:optimise -- --replace  # then delete the originals
```

Requires ImageMagick. Update references (CSS, JSX, product rows) before using
`--replace`.

## Known limits

- Map tiles default to OpenStreetMap's community server, which their usage
  policy does not cover for production traffic. Set `VITE_MAP_TILE_URL` to a
  provider plan as traffic grows; addresses are also looked up with Nominatim,
  which has the same constraint.
- Wholesale prices require an approved `Dealer application`; approve it in
  Operations → Requests.
- The SSD storage filter is hidden until the shop fills in the new SSD size
  field in the admin editor; see `ROADMAP.md` for the rest of the backlog and
  what is blocking each item.
