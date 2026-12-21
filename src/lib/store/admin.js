// Saving a product from the admin page: checks the fields, keeps Stripe in step, stores the
// catalog, then asks Vercel to rebuild the site so the shop pages show the change.
import { products as base, categories, shelves } from '../../data/content.js'
import { loadCatalog, saveCatalog, toCents, formatUSD } from './catalog.js'
import { stripe } from './stripe.js'

const text = (v, max = 300) => String(v ?? '').trim().slice(0, max)
const lines = (v, max = 30) => (Array.isArray(v) ? v : String(v ?? '').split(/\n+/)).map((x) => text(x, 1500)).filter(Boolean).slice(0, max)
export const slugify = (s) => String(s).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80)

export async function allProducts() {
  const catalog = await loadCatalog()
  const bySlug = new Map(catalog.map((p) => [p.slug, p]))
  const list = base.map((p) => ({ ...p, ...(bySlug.get(p.slug) || {}), fromCode: true, edited: bySlug.has(p.slug) }))
  for (const p of catalog) if (!base.some((b) => b.slug === p.slug)) list.push({ ...p, edited: true })
  return list
}

export async function saveProduct(input, origin) {
  const catalog = await loadCatalog()
  const editing = text(input.slug, 80)
  const existing = editing ? (await allProducts()).find((p) => p.slug === editing) : null
  if (editing && !existing) throw new Error('That product no longer exists.')

  const title = text(input.title, 120)
  if (!title) throw new Error('Please give the product a name.')
  const shelf = shelves.some((s) => s.id === input.shelf) ? input.shelf : null
  if (!shelf) throw new Error('Please choose a shelf.')
  const category = categories.some((c) => c.id === input.category) ? input.category : categories[0].id

  let slug = existing?.slug
  if (!slug) {
    const taken = new Set((await allProducts()).map((p) => p.slug))
    slug = slugify(title) || 'product'
    for (let n = 2; taken.has(slug); n++) slug = `${slugify(title)}-${n}`
  }

  const cents = toCents(input.price)
  const image = typeof input.image === 'string' && /^images\/[\w.\-]+$/.test(input.image) ? input.image : existing?.image || null
  // A cover video: a new upload, '' to remove it, or nothing to keep what is there.
  const video = typeof input.video === 'string' && /^videos\/[\w.\-]+$/.test(input.video) ? input.video : input.video === '' ? null : existing?.video
  // Extra gallery pictures, in order: uploads ('images/...') or pictures kept in the code
  // ('/assets/products/...'). Not sent = keep what is there.
  const okPic = (x) => typeof x === 'string' && (/^images\/[\w.\-]+$/.test(x) || /^\/assets\/products\/[\w.\-]+\.(webp|jpe?g|png)$/.test(x))
  const images = Array.isArray(input.images) ? input.images.filter(okPic).slice(0, 12) : existing?.images
  const files = (Array.isArray(input.files) ? input.files : [])
    .filter((f) => f && /^files\/[\w.\-]+$/.test(f.pathname))
    .map((f) => ({ pathname: f.pathname, name: text(f.name, 120) || f.pathname.split('/').pop(), size: Number(f.size) || 0 }))
    .slice(0, 10)

  const p = {
    ...(existing ? stripFlags(existing) : {}),
    slug,
    title,
    shelf,
    category,
    type: text(input.type, 80),
    price: cents ? formatUSD(cents) : null,
    subtitle: text(input.subtitle, 200) || undefined,
    line: text(input.line, 200),
    problem: text(input.problem, 400),
    body: lines(input.body),
    receive: lines(input.receive),
    alt: text(input.alt, 200) || title,
    canva: Boolean(input.canva),
    website: Boolean(input.website),
    poppy: Boolean(input.poppy),
    featured: Boolean(input.featured),
    comingSoon: Boolean(input.comingSoon),
    hidden: Boolean(input.hidden),
    image,
    images,
    video,
    files,
    updatedAt: new Date().toISOString(),
  }

  await syncStripe(p, cents, origin)

  const i = catalog.findIndex((x) => x.slug === slug)
  if (i >= 0) catalog[i] = p
  else catalog.push(p)
  await saveCatalog(catalog)
  const rebuilding = await rebuild()
  return { product: p, rebuilding }
}

function stripFlags(p) {
  const { fromCode, edited, sellsHere, beacons, payhip, stripe, ...rest } = p
  return rest
}

async function syncStripe(p, cents, origin) {
  const s = stripe()
  if (!s || !cents || p.tailor) return
  const info = {
    name: p.title,
    description: p.line || undefined,
    images: p.image ? [`${origin}/media/${p.image}`] : [],
    metadata: { slug: p.slug },
    active: !p.hidden,
  }
  if (p.stripeProduct) await s.products.update(p.stripeProduct, info)
  else p.stripeProduct = (await s.products.create(info)).id

  // Stripe prices cannot change, so a new price replaces the old one.
  if (p.stripePrice && p.stripeCents === cents) return
  const price = await s.prices.create({ product: p.stripeProduct, unit_amount: cents, currency: 'usd' })
  await s.products.update(p.stripeProduct, { default_price: price.id })
  if (p.stripePrice) await s.prices.update(p.stripePrice, { active: false })
  p.stripePrice = price.id
  p.stripeCents = cents
}

async function rebuild() {
  const hook = process.env.VERCEL_DEPLOY_HOOK_URL
  if (!hook) return false
  const res = await fetch(hook, { method: 'POST' }).catch(() => null)
  return Boolean(res?.ok)
}

export function setupStatus() {
  return {
    stripe: Boolean(process.env.STRIPE_SECRET_KEY),
    testMode: (process.env.STRIPE_SECRET_KEY || '').startsWith('sk_test_'),
    storage: Boolean(process.env.BLOB_READ_WRITE_TOKEN),
    rebuild: Boolean(process.env.VERCEL_DEPLOY_HOOK_URL),
    webhook: Boolean(process.env.STRIPE_WEBHOOK_SECRET),
    email: Boolean(process.env.RESEND_API_KEY),
  }
}
