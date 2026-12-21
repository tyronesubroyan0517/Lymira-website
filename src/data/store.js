// Products as the site shows them: src/data/content.js plus anything added or edited on
// the admin page (read from the store catalog when the site is built).
import { products as base } from './content.js'
import { loadCatalog, mergeProducts, sellsHere } from '../lib/store/catalog.js'
import { usingBlob } from '../lib/store/storage.js'

let catalog = []
try {
  catalog = await loadCatalog()
} catch (e) {
  // With the real store connected, a failed read must stop the build, so Vercel keeps
  // the last good version of the site instead of publishing one with products missing.
  if (usingBlob()) throw e
  console.warn('[store] catalog not loaded:', e.message)
}

// Renamed products. A record saved on the admin page before the rename still carries the
// old name, so the new name and short description from content.js win until it is saved again.
const renamed = { "Poppy's Feelings Bundle": 'poppys-feelings-bundle', "Hugo's Kindness Bundle": 'hugos-kindness-bundle' }
const renameOld = (p) => {
  const fresh = renamed[p.title] === p.slug && base.find((b) => b.slug === p.slug)
  return fresh ? { ...p, title: fresh.title, line: fresh.line, alt: fresh.alt } : p
}

export const products = mergeProducts(base, catalog).map(renameOld).map((p) => ({ ...p, sellsHere: sellsHere(p) }))
export const productImage = (p) => (p.image ? `/media/${p.image}` : null)
