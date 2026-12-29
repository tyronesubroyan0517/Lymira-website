// The store catalog: products added or edited on the admin page.
// Each entry is a full product record. It is merged over the products written in
// src/data/content.js (same slug = replaces it; new slug = a new product).
import { readJSON, writeJSON } from './storage.js'

export const CATALOG_PATH = 'catalog/products.json'

export async function loadCatalog() {
  const data = await readJSON(CATALOG_PATH)
  return Array.isArray(data?.products) ? data.products : []
}

export async function saveCatalog(products) {
  // Keep a dated copy of the list as it was, so a mistake can be undone.
  const before = await readJSON(CATALOG_PATH)
  if (before) await writeJSON(`catalog/backups/${new Date().toISOString().replace(/[:.]/g, '-')}.json`, before)
  await writeJSON(CATALOG_PATH, { updatedAt: new Date().toISOString(), products })
}

// A product can be bought on this site when it has a Stripe price and at least one file.
export const sellsHere = (p) => Boolean(p.stripePrice && p.files?.length && !p.comingSoon && !p.tailor)

export function mergeProducts(base, catalog) {
  const bySlug = new Map(catalog.map((p) => [p.slug, p]))
  const merged = base.map((p) => (bySlug.has(p.slug) ? { ...p, ...bySlug.get(p.slug) } : p))
  for (const p of catalog) if (!base.some((b) => b.slug === p.slug)) merged.push(p)
  return merged.filter((p) => !p.hidden)
}

// "$7.49" or "7.49" -> 749. Returns null when there is no usable price.
export function toCents(price) {
  const n = parseFloat(String(price ?? '').replace(/[^0-9.]/g, ''))
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : null
}

export const formatUSD = (cents) => `$${(cents / 100).toFixed(2).replace(/\.00$/, '')}`
