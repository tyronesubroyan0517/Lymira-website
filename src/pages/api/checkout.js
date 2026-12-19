// The cart (or "Buy now") posts one or more product slugs here. Creates a Stripe Checkout
// page for them and sends the buyer to it.
import { stripe } from '../../lib/store/stripe.js'
import { loadCatalog, sellsHere } from '../../lib/store/catalog.js'
import { itemsMetadata, MAX_ITEMS } from '../../lib/store/orders.js'
import { site } from '../../data/content.js'
export const prerender = false

export async function POST({ request, url, redirect }) {
  const form = await request.formData()
  const wanted = [...new Set(form.getAll('slug').map(String))].slice(0, MAX_ITEMS)
  const catalog = await loadCatalog()
  const items = wanted.map((slug) => catalog.find((p) => p.slug === slug && !p.hidden)).filter((p) => p && sellsHere(p))
  const s = stripe()
  if (!s || !items.length) {
    const one = wanted.length === 1 && (catalog.find((p) => p.slug === wanted[0])?.beacons)
    return redirect(one || (wanted.length > 1 ? '/cart?unavailable=1' : site.store), 303)
  }
  const back = form.get('from') === 'cart' ? '/cart' : `/products/${items[0].slug}`

  const session = await s.checkout.sessions.create({
    mode: 'payment',
    line_items: items.map((p) => ({ price: p.stripePrice, quantity: 1 })),
    metadata: itemsMetadata(items.map((p) => p.slug)),
    allow_promotion_codes: true,
    customer_creation: 'if_required',
    custom_text: { submit: { message: 'Your downloads are ready the moment you pay. You will also receive them by email.' } },
    success_url: `${url.origin}/thank-you?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${url.origin}${back}`,
  })
  return redirect(session.url, 303)
}
