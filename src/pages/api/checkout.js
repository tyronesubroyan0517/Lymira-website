// "Buy now" on a product page posts here. Creates a Stripe Checkout page and sends the buyer to it.
import { stripe } from '../../lib/store/stripe.js'
import { loadCatalog, sellsHere } from '../../lib/store/catalog.js'
import { site } from '../../data/content.js'
export const prerender = false

export async function POST({ request, url, redirect }) {
  const form = await request.formData()
  const slug = String(form.get('slug') || '')
  const p = (await loadCatalog()).find((x) => x.slug === slug && !x.hidden)
  const s = stripe()
  if (!s || !p || !sellsHere(p)) return redirect(p?.beacons || site.store, 303)

  const session = await s.checkout.sessions.create({
    mode: 'payment',
    line_items: [{ price: p.stripePrice, quantity: 1 }],
    metadata: { slug: p.slug },
    allow_promotion_codes: true,
    customer_creation: 'if_required',
    // Digital goods: the buyer agrees to immediate delivery.
    custom_text: { submit: { message: 'Your download is ready the moment you pay. You will also receive it by email.' } },
    success_url: `${url.origin}/thank-you?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${url.origin}/products/${p.slug}`,
  })
  return redirect(session.url, 303)
}
