# Lymira Creations website

Mobile-first site for lymiracollective.com, built with Astro, GSAP and Lenis.

## Run it

```bash
npm install
npm run dev        # local preview at http://localhost:4321
npm run build      # writes dist/
```

## Editing

| To change | Edit |
|---|---|
| Products, prices, reviews, contact links | `src/data/content.js` |
| Pages | `src/pages/` (one file per page; product pages come from `products/[slug].astro`) |
| Header, footer, page transitions | `src/layouts/Layout.astro` |
| Colours, fonts, spacing | `src/styles/global.css` |
| Animation | `src/scripts/motion.js` |

A product with `price: null` shows "See price". Every product is sold through the site's own
store; one that is not on sale yet (no download file on the admin page) shows "Order on WhatsApp".

## Product pictures (the gold tablets)

Every product shows in the champagne-gold tablet as a swipeable gallery: its pictures first, then its
video (if any), which plays when swiped to. Make pictures exactly 700 × 992 pixels; other shapes are cropped to fill, centred.
On the admin page: "Main picture", "More pictures" (add, reorder, remove) and "Cover video".
In the code: `public/assets/products/<slug>.webp`, then `<slug>-2.webp` … `<slug>-9.webp`, and
`<slug>-end.mp4` for a video (last slide). Pictures added on the admin page take the place of the ones in the code.

## Motion

- Page transitions between every page (Astro view transitions) and smooth scrolling (Lenis)
- Home hero: the boutique facade with eight watercolour butterflies, each with five poses
- Home: the girl at the shop door. Scrolling moves closer to the door; tapping it pushes
  through into the shop page
- Shop: the wall of doors links to each shelf
- Everything calms down when a visitor's device is set to reduce motion

## Welcome gift pop-up

New visitors see the free ebook offer once, a moment after their first page opens
(`src/components/GiftPopup.astro`). Until `giftForm` in `src/data/content.js` holds an email
service's sign-up form address, the button opens WhatsApp to ask Yuri for the ebook.

## Prices and checkout

- Prices are in US dollars with dirhams beside them, converted at the fixed peg in `src/data/content.js`
- A product sells on this site (Stripe Checkout, then an instant download) once it has a price and
  at least one download file, added on the admin page. Until then its button says "Order on WhatsApp".
- Tailor-made and custom storybook prices are at the top of `src/pages/tailor-made.astro`

## The store (admin page, Stripe, downloads)

Go to `/admin` and sign in with the admin password. There you can add a product, or edit any
existing one: name, shelf, price, picture, words, and the files the buyer downloads.
Saving updates Stripe, stores everything in a private Vercel Blob store, and rebuilds the
site, so the change is live in about two minutes.

How a sale works: Add to cart (or Buy now for one item) → the cart page (`/cart`) → Stripe Checkout → `/thank-you` with download buttons (valid 30 days)
→ an email with the same link (when Resend is set up). Download files are private and are only
handed out after Stripe confirms the payment. Every order shows the free ebook gift.

| Code | Does |
|---|---|
| `src/pages/admin/` | The admin pages |
| `src/pages/api/` | Checkout, downloads, Stripe webhook, admin sign-in, uploads, saving |
| `src/pages/thank-you.astro` | The page buyers land on after paying |
| `src/pages/cart.astro`, `src/scripts/cart.js` | The cart (kept in the visitor's browser) and the header cart button |
| `src/lib/store/` | Catalog, storage, Stripe, sign-in |
| `src/data/store.js` | Products as the site shows them: `content.js` plus the admin catalog |

### Setting it up in Vercel (Settings → Environment Variables)

Keys are pasted into Vercel only. Never put them in this repository.

| Variable | Where it comes from |
|---|---|
| `BLOB_READ_WRITE_TOKEN` | Added for you when you create a **Private** Blob store (Storage tab) and connect it to the project |
| `STRIPE_SECRET_KEY` | Stripe → Developers → API keys → Secret key. Start with the test key (`sk_test_…`) |
| `ADMIN_PASSWORD` | A long password you choose for `/admin` |
| `VERCEL_DEPLOY_HOOK_URL` | Vercel → Settings → Git → Deploy Hooks → create one for `main` |
| `STRIPE_WEBHOOK_SECRET` | Stripe → Developers → Webhooks → add endpoint `https://www.lymiracollective.com/api/stripe-webhook` (the www address: Stripe does not follow redirects) with `checkout.session.completed` and `checkout.session.async_payment_succeeded` → Signing secret |
| `RESEND_API_KEY` (optional) | Resend → API keys. Emails buyers their download link. Needs the sending domain verified in Resend |
| `STORE_EMAIL_FROM` (optional) | Sender, default `Lymira Creations <hello@lymiracollective.com>` |
| `SITE_URL` (optional) | `https://www.lymiracollective.com` (the main address; the plain domain forwards to it) |

After adding them, redeploy once. `/admin` shows which ones are connected.

### Safety

- Admin sign-in allows 5 tries per visitor in 15 minutes (`src/lib/store/tries.js`). The count is kept in the
  running server's memory. For a stronger second lock, add a rate limit on `/api/admin/login` in Vercel → Firewall.
- Changing `ADMIN_PASSWORD` signs everyone out once the site is redeployed.
- Every save keeps the previous product list in the Blob store, under `catalog/backups/`. To undo a mistake, copy
  the backup you want over `catalog/products.json`.
- A fully refunded order can no longer be downloaded.
- Browser protections are the `headers` in `vercel.json`.
- Run `npm audit` every month and keep Astro and `@astrojs/vercel` up to date.

### Trying it locally

`ADMIN_PASSWORD=anything npm run dev`, then open http://localhost:4321/admin. Without a Blob
token, uploads and the catalog are kept in a local `.data/` folder (ignored by git).

## Adding artwork

Every image area is a labelled placeholder until its file exists. Put a file with the
right name in `public/assets/` (webp, jpg, png or svg) and rebuild. The names are listed
in `public/assets/README.md`. A hero video can go in as `public/assets/brand/hero-banner.mp4`.

## Deploying

In Vercel, create a new project from this repository. `vercel.json` and the Vercel adapter in
`astro.config.mjs` set everything else (pages are static; the store routes run as a function).
The domain is added later, once the site is finished.

## Design skills

`.claude/skills/` holds two third-party skills (both MIT licensed) that guide design work in
Claude Code sessions on this repository: `ui-ux-pro-max` and `design-motion-principles`.
