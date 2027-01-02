// Meta Pixel: tells Meta when a visitor opens a page, adds to the cart, starts checkout or pays.
//
// - Only runs on the real website, never on previews or the admin pages.
// - Visitors in the UK and Europe are left out, because the law there asks for their consent
//   first and the site has no cookie question yet.
// - The thank-you address holds the buyer's private download key, so Meta's script never loads
//   on that page. The sale is reported from /sale-recorded instead, which has a clean address.
import { site } from '../data/content.js'

const SALE = 'lymira-sale'
const CONSENT_ZONES = /^(Europe\/|Arctic\/|Atlantic\/(Azores|Canary|Faeroe|Faroe|Madeira|Reykjavik)$|Asia\/(Famagusta|Nicosia)$|Africa\/Ceuta$)/

function allowed() {
  if (!site.metaPixel || location.origin !== site.domain) return false
  try {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone
    return Boolean(zone) && !CONSENT_ZONES.test(zone)
  } catch {
    return false
  }
}

function load() {
  if (window.fbq) return
  const fbq = (window.fbq = function () {
    fbq.callMethod ? fbq.callMethod.apply(fbq, arguments) : fbq.queue.push(arguments)
  })
  window._fbq = fbq
  fbq.push = fbq
  fbq.loaded = true
  fbq.version = '2.0'
  fbq.queue = []
  fbq.disablePushState = true // page changes are reported below, once each
  const s = document.createElement('script')
  s.async = true
  s.src = 'https://connect.facebook.net/en_US/fbevents.js'
  document.head.append(s)
  fbq('set', 'autoConfig', false, site.metaPixel) // no automatic reading of buttons and page text
  fbq('init', site.metaPixel)
}

const items = (slugs, cents) => ({ content_ids: slugs, content_type: 'product', value: cents / 100, currency: 'USD' })
const onThankYou = () => location.pathname.startsWith('/thank-you')

function pageView() {
  if (onThankYou()) return reportSale()
  load()
  window.fbq('track', 'PageView')
  const add = document.querySelector('main [data-add-to-cart][data-cents]')
  if (add) window.fbq('track', 'ViewContent', items([add.dataset.addToCart], Number(add.dataset.cents)))
}

function reportSale() {
  const sale = document.getElementById('sale')?.dataset
  if (!sale) return
  try {
    if (localStorage.getItem(SALE) === sale.id) return // the page was refreshed
    localStorage.setItem(SALE, sale.id)
    sessionStorage.setItem(SALE, JSON.stringify(sale))
  } catch {
    return
  }
  const frame = document.createElement('iframe')
  frame.referrerPolicy = 'no-referrer'
  frame.src = '/sale-recorded'
  frame.hidden = true
  frame.title = ''
  document.body.append(frame)
}

// Runs inside /sale-recorded.
export function sendSale() {
  if (!allowed()) return
  let sale
  try {
    sale = JSON.parse(sessionStorage.getItem(SALE))
    sessionStorage.removeItem(SALE)
  } catch {}
  if (!sale) return
  load()
  window.fbq('track', 'Purchase', { ...items(sale.slugs.split(','), Number(sale.cents)), currency: sale.currency }, { eventID: sale.id })
}

export function initPixel() {
  if (!allowed()) return
  document.addEventListener('astro:page-load', pageView)
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-add-to-cart][data-cents]')
    if (b && !b.classList.contains('is-in-cart')) window.fbq?.('track', 'AddToCart', items([b.dataset.addToCart], Number(b.dataset.cents)))
  }, true)
  document.addEventListener('submit', (e) => {
    if (e.target.getAttribute('action') !== '/api/checkout') return
    const slugs = new FormData(e.target).getAll('slug').map(String)
    let cents = Number(document.querySelector('main [data-add-to-cart][data-cents]')?.dataset.cents) || 0
    const cart = document.getElementById('cart-data')
    if (cart) {
      const data = JSON.parse(cart.textContent)
      cents = slugs.reduce((sum, s) => sum + (data[s]?.cents || 0), 0)
    }
    window.fbq?.('track', 'InitiateCheckout', items(slugs, cents))
  })
}
