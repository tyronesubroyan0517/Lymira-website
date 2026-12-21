// The list of pages Google should read, built from the same product list the shop uses,
// so new products appear here at the next build.
import { site, shelves } from '../data/content.js'
import { products } from '../data/store.js'

export function GET() {
  const pages = ['/', '/story', '/shop', '/tailor-made', '/contact']
  const shelfPages = shelves.filter((s) => s.id !== 'tailor-made').map((s) => `/shop/${s.id}`)
  const productPages = products.map((p) => `/products/${p.slug}`)
  const urls = [...pages, ...shelfPages, ...productPages]
    .map((path) => `  <url><loc>${new URL(path, site.domain).href}</loc></url>`)
    .join('\n')
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } })
}
