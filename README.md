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
| Products, prices, Payhip links, reviews, contact links | `src/data/content.js` |
| Pages | `src/pages/` (one file per page; product pages come from `products/[slug].astro`) |
| Header, footer, page transitions | `src/layouts/Layout.astro` |
| Colours, fonts, spacing | `src/styles/global.css` |
| Animation | `src/scripts/motion.js` |

A product with `price: null` shows "See price in store". A product with `url: null`
sends the buy button to the main Payhip store page.

## Motion

- Page transitions between every page (Astro view transitions) and smooth scrolling (Lenis)
- Home hero: watercolour butterflies fly across the scene, the lantern flickers, the lady and lantern settle in
- Featured creations: a 3D rail per shelf, switched with the tabs (`src/scripts/rail.js`)
- Shop: the wall of doors links to each shelf
- Everything calms down when a visitor's device is set to reduce motion

## Prices and checkout

- Prices are in US dollars with dirhams beside them, converted at the fixed peg in `src/data/content.js`
- Buy buttons go to Payhip's payment page. Give a product a `stripe: 'https://buy.stripe.com/...'`
  Payment Link in `src/data/content.js` and its Buy button goes to Stripe instead
- Tailor-made and custom storybook prices are at the top of `src/pages/tailor-made.astro`

## Full banner

Put the wide banner artwork at `public/assets/brand/banner.webp` (or .jpg/.png) and the home
page shows it full width at the top, with the butterflies flying over it.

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
