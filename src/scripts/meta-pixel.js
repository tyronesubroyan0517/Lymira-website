// Meta Pixel: tells Lymira's Meta ad account what happens on the site, so ads can find buyers.
// Nothing is loaded from Meta until the visitor says yes to the cookie question.
// The pixel's number is `metaPixel` in src/data/content.js; without it, all of this is off.
const CHOICE = 'lymira-ad-cookies' // 'yes' or 'no'
const SENT = 'lymira-orders-sent'

const get = (k) => { try { return localStorage.getItem(k) } catch { return null } }
const set = (k, v) => { try { localStorage.setItem(k, v) } catch {} }
const box = () => document.getElementById('cookie-ask')
const pixelId = () => box()?.dataset.pixel

function load(id) {
  if (!window.fbq) {
    const n = window.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments) }
    window._fbq = n
    n.push = n; n.loaded = true; n.version = '2.0'; n.queue = []
    n.disablePushState = true // page views are sent below, once per page
    const s = document.createElement('script')
    s.async = true
    s.src = 'https://connect.facebook.net/en_US/fbevents.js'
    document.head.append(s)
    n('set', 'autoConfig', false, id) // only what is listed here is sent, not every button press
    n('init', id)
  }
  window.fbq('consent', 'grant')
}

const allowed = () => Boolean(pixelId()) && get(CHOICE) === 'yes'
const track = (name, data) => { if (allowed()) { load(pixelId()); window.fbq('track', name, data) } }
const details = (items) => ({
  content_ids: items.map((p) => p.slug),
  content_type: 'product',
  value: items.reduce((sum, p) => sum + p.cents, 0) / 100,
  currency: 'USD',
})

function productHere() {
  const el = document.querySelector('[data-pixel-product]')
  return el && { slug: el.dataset.pixelProduct, cents: Number(el.dataset.cents) || 0 }
}
function itemsIn(form) {
  let cart = {}
  try { cart = JSON.parse(document.getElementById('cart-data')?.textContent || '{}') } catch {}
  const here = productHere()
  return [...form.querySelectorAll('input[name=slug]')].map(({ value }) => ({ slug: value, cents: cart[value]?.cents ?? (here?.slug === value ? here.cents : 0) }))
}

// The thank-you address is the buyer's key to their downloads, so Meta's code never runs on
// that page. The order is sent from a small hidden page with a plain address instead.
function sendOrder(el) {
  const { eid } = el.dataset
  const sent = (get(SENT) || '').split(',').filter(Boolean)
  if (sent.includes(eid)) return
  set(SENT, [...sent, eid].slice(-20).join(','))
  const f = document.createElement('iframe')
  f.hidden = true
  f.title = ''
  f.referrerPolicy = 'no-referrer'
  Object.assign(f.dataset, el.dataset, { pixel: pixelId() })
  f.src = '/order-recorded'
  document.body.append(f)
}

// Runs inside that hidden page.
export function recordOrder() {
  let d
  try { d = window.frameElement?.dataset } catch {}
  if (!d?.pixel || !d.eid || get(CHOICE) !== 'yes') return
  load(d.pixel)
  window.fbq('track', 'Purchase', {
    content_ids: d.items.split(',').filter(Boolean),
    content_type: 'product',
    value: Number(d.cents) / 100,
    currency: d.currency,
  }, { eventID: d.eid })
}

function visit() {
  if (!allowed()) return
  if (document.querySelector('[data-pixel-private]')) {
    const order = document.querySelector('[data-pixel-order]')
    if (order) sendOrder(order)
    return
  }
  track('PageView')
  const p = productHere()
  if (p) track('ViewContent', details([p]))
}

function choose(answer) {
  const before = get(CHOICE)
  set(CHOICE, answer)
  box().hidden = true
  if (answer === 'yes' && before !== 'yes') visit()
  if (answer === 'no') {
    window.fbq?.('consent', 'revoke')
    const root = location.hostname.split('.').slice(-2).join('.')
    for (const name of ['_fbp', '_fbc']) for (const d of ['', `; domain=.${root}`]) document.cookie = `${name}=; path=/; max-age=0${d}`
  }
}

// One question at a time: on a first visit the welcome gift goes first.
function ask() {
  if (get(CHOICE)) return
  const giftDlg = document.getElementById('gift-popup')
  if (!giftDlg || get('lymira-gift-seen')) { box().hidden = false; return }
  giftDlg.addEventListener('close', () => { if (!get(CHOICE)) box().hidden = false }, { once: true })
}

let bound = false
export function initPixel() {
  if (bound) return
  bound = true
  document.addEventListener('astro:page-load', () => {
    if (!pixelId()) return
    ask()
    visit()
  })
  // On the way down, so the cart button still shows whether the item was already in the cart.
  document.addEventListener('click', (e) => {
    const answer = e.target.closest('[data-cookie-answer]')
    if (answer) return choose(answer.dataset.cookieAnswer)
    if (e.target.closest('[data-cookie-open]')) { box().hidden = false; box().querySelector('button').focus(); return }
    const add = e.target.closest('[data-add-to-cart]')
    const p = productHere()
    if (add && p && !add.classList.contains('is-in-cart')) track('AddToCart', details([p]))
  }, true)
  document.addEventListener('submit', (e) => {
    if (e.target.getAttribute('action') !== '/api/checkout') return
    const items = itemsIn(e.target)
    if (items.length) track('InitiateCheckout', { ...details(items), num_items: items.length })
  }, true)
}
