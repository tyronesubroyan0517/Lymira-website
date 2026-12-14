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
| Products, prices, Beacons links, reviews, contact links | `src/data/content.js` |
| Pages | `src/pages/` (one file per page; product pages come from `products/[slug].astro`) |
| Header, footer, page transitions | `src/layouts/Layout.astro` |
| Colours, fonts, spacing | `src/styles/global.css` |
| Animation | `src/scripts/motion.js` |

A product with `price: null` shows "See price in store". A product without a `beacons:` link
sends the buy button to the Beacons store home page.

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
service's sign-up form address, the button opens the ebook's Beacons page.

## Prices and checkout

- Prices are in US dollars with dirhams beside them, converted at the fixed peg in `src/data/content.js`
- Buy buttons go to the product's Beacons page (`beacons:` in `src/data/content.js`).
  Products without one go to the Beacons store home page. A `stripe:` Payment Link overrides Beacons.
- Tailor-made and custom storybook prices are at the top of `src/pages/tailor-made.astro`

## Adding artwork

Every image area is a labelled placeholder until its file exists. Put a file with the
right name in `public/assets/` (webp, jpg, png or svg) and rebuild. The names are listed
in `public/assets/README.md`. A hero video can go in as `public/assets/brand/hero-banner.mp4`.

## Deploying

In Vercel, create a new project from this repository. `vercel.json` sets everything else.
The domain is added later, once the site is finished.

## Design skills

`.claude/skills/` holds two third-party skills (both MIT licensed) that guide design work in
Claude Code sessions on this repository: `ui-ux-pro-max` and `design-motion-principles`.
