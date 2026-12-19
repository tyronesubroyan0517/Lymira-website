// Looks up a paid order from its Stripe Checkout session id.
// The session id in the thank-you link is long and random, so it works as the buyer's key.
import { stripe } from './stripe.js'
import { loadCatalog } from './catalog.js'

export const DOWNLOAD_DAYS = 30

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
  const expired = Date.now() / 1000 - session.created > DOWNLOAD_DAYS * 86400
  const product = (await loadCatalog()).find((p) => p.slug === session.metadata?.slug)
  return { session, paid: true, expired, product }
}
