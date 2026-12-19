// The shopping cart. Kept in the visitor's browser (localStorage) as a list of product slugs.
// Digital products, so each one is in the cart at most once.
const KEY = 'lymira-cart'
const MAX = 20
const AED = 3.6725

export function readCart() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '[]')
    return Array.isArray(v) ? v.filter((s) => typeof s === 'string').slice(0, MAX) : []
  } catch {
    return []
  }
}
function writeCart(list) {
  try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX))) } catch {}
  window.dispatchEvent(new Event('lymira-cart'))
}
export const addToCart = (slug) => { const c = readCart(); if (!c.includes(slug)) writeCart([...c, slug]) }
export const removeFromCart = (slug) => writeCart(readCart().filter((s) => s !== slug))

const money = (cents) => `$${(cents / 100).toFixed(2)}`
const aed = (cents) => `AED ${Math.round((cents / 100) * AED).toLocaleString('en-US')}`

function paintBadge() {
  const n = readCart().length
  document.querySelectorAll('[data-cart-count]').forEach((el) => {
    el.textContent = String(n)
    el.hidden = n === 0
  })
  document.querySelectorAll('[data-cart-link]').forEach((el) => el.setAttribute('aria-label', n ? `Cart, ${n} item${n > 1 ? 's' : ''}` : 'Cart, empty'))
}

function paintAddButtons() {
  const cart = readCart()
  document.querySelectorAll('[data-add-to-cart]').forEach((btn) => {
    const inCart = cart.includes(btn.dataset.addToCart)
    btn.classList.toggle('is-in-cart', inCart)
    btn.querySelector('[data-label]').textContent = inCart ? 'In your cart · View' : 'Add to cart'
  })
}

function toast(text) {
  let t = document.getElementById('cart-toast')
  if (!t) {
    t = document.createElement('div')
    t.id = 'cart-toast'
    t.className = 'cart-toast'
    t.setAttribute('role', 'status')
    document.body.append(t)
  }
  t.innerHTML = ''
  const span = document.createElement('span')
  span.textContent = text
  const a = document.createElement('a')
  a.href = '/cart'
  a.textContent = 'View cart →'
  t.append(span, a)
  t.classList.add('show')
  clearTimeout(t._h)
  t._h = setTimeout(() => t.classList.remove('show'), 3800)
}

function cartPage() {
  const root = document.getElementById('cart-page')
  if (!root) return
  let data = {}
  try { data = JSON.parse(document.getElementById('cart-data').textContent) } catch {}
  const list = root.querySelector('[data-cart-items]')
  const empty = root.querySelector('[data-cart-empty]')
  const summary = root.querySelector('[data-cart-summary]')
  const form = root.querySelector('form')
  root.querySelector('[data-cart-unavailable]').hidden = !/unavailable/.test(location.search)

  // Drop anything that can no longer be bought here.
  const cart = readCart()
  const valid = cart.filter((s) => data[s])
  if (valid.length !== cart.length) writeCart(valid)

  list.innerHTML = ''
  form.querySelectorAll('input[name=slug]').forEach((i) => i.remove())
  let total = 0
  for (const slug of valid) {
    const p = data[slug]
    total += p.cents
    const li = document.createElement('li')
    li.className = 'cart-item'
    li.innerHTML = `
      <a class="cart-thumb" href="${p.href}">${p.image ? `<img src="${p.image}" alt="" width="96" height="96" loading="lazy">` : ''}</a>
      <div class="cart-info">
        <p class="card-meta"></p>
        <a class="cart-title" href="${p.href}"></a>
        <button type="button" class="cart-remove">Remove</button>
      </div>
      <p class="cart-price"></p>`
    li.querySelector('.card-meta').textContent = p.type || ''
    li.querySelector('.cart-title').textContent = p.title
    li.querySelector('.cart-price').textContent = money(p.cents)
    li.querySelector('.cart-remove').addEventListener('click', () => { removeFromCart(slug); cartPage() })
    list.append(li)
    const input = document.createElement('input')
    input.type = 'hidden'
    input.name = 'slug'
    input.value = slug
    form.append(input)
  }
  empty.hidden = valid.length > 0
  summary.hidden = valid.length === 0
  list.hidden = valid.length === 0
  root.querySelector('[data-cart-total]').textContent = money(total)
  root.querySelector('[data-cart-aed]').textContent = aed(total)
  root.querySelector('[data-cart-n]').textContent = `${valid.length} item${valid.length === 1 ? '' : 's'}`
}

let bound = false
export function initCart() {
  const paint = () => { paintBadge(); paintAddButtons() }
  if (!bound) {
    bound = true
    window.addEventListener('lymira-cart', paint)
    window.addEventListener('storage', (e) => e.key === KEY && (paint(), cartPage()))
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-add-to-cart]')
      if (!btn) return
      e.preventDefault()
      if (btn.classList.contains('is-in-cart')) { location.href = '/cart'; return }
      addToCart(btn.dataset.addToCart)
      toast(`${btn.dataset.title || 'Item'} is in your cart`)
    })
    document.addEventListener('astro:page-load', () => { paint(); cartPage() })
  }
  paint()
  cartPage()
}
