// Stripe calls this after a payment. It emails the buyer their download link (through Resend,
// when RESEND_API_KEY is set). The thank-you page works without it.
import { stripe } from '../../lib/store/stripe.js'
import { loadCatalog } from '../../lib/store/catalog.js'
import { site } from '../../data/content.js'
import { orderSlugs } from '../../lib/store/orders.js'
export const prerender = false

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

export async function POST({ request, url }) {
  const s = stripe()
  const secret = process.env.STRIPE_WEBHOOK_SECRET
  if (!s || !secret) return new Response('Not set up', { status: 503 })
  let event
  try {
    event = s.webhooks.constructEvent(await request.text(), request.headers.get('stripe-signature'), secret)
  } catch {
    return new Response('Bad signature', { status: 400 })
  }
  if (event.type !== 'checkout.session.completed' && event.type !== 'checkout.session.async_payment_succeeded') return new Response('ok')
  const session = event.data.object
  if (session.payment_status !== 'paid') return new Response('ok')

  const to = session.customer_details?.email
  if (to && process.env.RESEND_API_KEY) {
    const catalog = await loadCatalog()
    const titles = orderSlugs(session.metadata).map((slug) => catalog.find((x) => x.slug === slug)?.title).filter(Boolean)
    const title = titles.length === 1 ? titles[0] : titles.length ? `${titles.length} items` : 'your order'
    const list = titles.length > 1 ? `<ul>${titles.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''
    const link = `${process.env.SITE_URL || url.origin}/thank-you?session_id=${session.id}`
    const html = `<div style="font-family:Georgia,serif;color:#3A2C35;font-size:17px;line-height:1.6;max-width:520px">
<p>Thank you for your order.</p>
<p>Your download${titles.length > 1 ? 's are' : ' is'} ready${titles.length === 1 ? ` for <strong>${esc(title)}</strong>` : ':'}</p>${list}
<p><a href="${link}" style="display:inline-block;background:#56704F;color:#FCF5EB;padding:12px 22px;border-radius:999px;text-decoration:none">Download your files</a></p>
<p>The link works for 30 days. Every order includes a free ebook, <em>The Last Time I Came Last</em>: <a href="${site.ebook}">get it here</a>.</p>
<p>With love,<br>Yuri, Lymira Creations</p></div>`
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.STORE_EMAIL_FROM || 'Lymira Creations <hello@lymiracollective.com>',
        to: [to],
        reply_to: site.email,
        subject: titles.length > 1 ? "Your Lymira Creations downloads" : `Your download: ${title}`,
        html,
      }),
    })
    // A failed email makes Stripe retry later.
    if (!res.ok) return new Response('Email failed', { status: 500 })
  }
  return new Response('ok')
}
