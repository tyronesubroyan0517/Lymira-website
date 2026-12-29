import { defineConfig } from 'astro/config'
import vercel from '@astrojs/vercel'

// Every page is built ahead of time, except the store's server routes
// (checkout, downloads, admin), which say `export const prerender = false`.
export default defineConfig({
  site: 'https://www.lymiracollective.com',
  build: { format: 'file' },
  trailingSlash: 'never',
  // Keep spaces between words and links exactly as before (Astro 7 would drop some).
  compressHTML: true,
  adapter: vercel({ maxDuration: 60 }),
  // The addresses the site answers on. Without this, server routes don't know their own
  // address, so form posts (admin login, checkout) are refused as "cross-site".
  security: {
    allowedDomains: [
      { protocol: 'https', hostname: 'www.lymiracollective.com' },
      { protocol: 'https', hostname: 'lymiracollective.com' },
      { protocol: 'https', hostname: '**.vercel.app' },
    ],
  },
})
