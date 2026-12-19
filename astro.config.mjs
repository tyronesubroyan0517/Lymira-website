import { defineConfig } from 'astro/config'
import vercel from '@astrojs/vercel'

// Every page is built ahead of time, except the store's server routes
// (checkout, downloads, admin), which say `export const prerender = false`.
export default defineConfig({
  site: 'https://www.lymiracollective.com',
  build: { format: 'file' },
  trailingSlash: 'never',
  adapter: vercel({ maxDuration: 60 }),
})
