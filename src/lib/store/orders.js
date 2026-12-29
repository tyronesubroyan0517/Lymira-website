// Orders: which products a Stripe Checkout session paid for.
// The session id in the thank-you link is long and random, so it works as the buyer's key.
import { stripe } from './stripe.js'
import { loadCatalog } from './catalog.js'

export const DOWNLOAD_DAYS = 30
export const MAX_ITEMS = 20

// Stripe metadata values hold at most 500 characters, so the list of slugs is split
// across keys items_0, items_1, ...
export function itemsMetadata(slugs) {
  const out = {}
  let i = 0, chunk = ''
  for (const s of slugs) {
    if (chunk && chunk.length + s.length + 1 > 480) { out[`items_${i++}`] = chunk; chunk = '' }
    chunk = chunk ? `${chunk},${s}` : s
  }
  if (chunk) out[`items_${i}`] = chunk
  return out
}

export function orderSlugs(metadata = {}) {
  if (metadata.slug) return [metadata.slug] // orders from before the cart
  const parts = []
  for (let i = 0; metadata[`items_${i}`]; i++) parts.push(...metadata[`items_${i}`].split(','))
  return parts.filter(Boolean)
}

export async function paidOrder(sessionId) {
  const s = stripe()
  if (!s || !/^cs_[A-Za-z0-9_]+$/.test(sessionId || '')) return null
  let session
  try {
    session = await s.checkout.sessions.retrieve(sessionId)
  } catch {
    return null
  }
  if (session.payment_status !== 'paid') return { session, paid: false }
  if (await refunded(s, session)) return { session, paid: false, refunded: true }
  const expired = Date.now() / 1000 - session.created > DOWNLOAD_DAYS * 86400
  const catalog = await loadCatalog()
  const products = orderSlugs(session.metadata).map((slug) => catalog.find((p) => p.slug === slug)).filter(Boolean)
  return { session, paid: true, expired, products }
}

// True when the whole payment was given back. If Stripe cannot be asked, the buyer keeps
// their downloads: a paying customer must never be locked out by a hiccup.
async function refunded(s, session) {
  if (!session.payment_intent) return false
  try {
    const pi = await s.paymentIntents.retrieve(String(session.payment_intent), { expand: ['latest_charge'] })
    return Boolean(pi.latest_charge?.refunded)
  } catch (e) {
    console.error('[refund check]', e.message)
    return false
  }
}
