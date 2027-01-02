// Motion layer: smooth scroll, scroll-driven reveals, the hero sequence, the pinned
// "four worlds" pan and the phone fan. Everything runs again after each page
// transition and is torn down before the next one. Reduced motion skips it all.
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { navigate } from 'astro:transitions/client'

gsap.registerPlugin(ScrollTrigger)

const reduce = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
let lenis = null
let ctx = null
let mm = null
let extras = []

function startLenis() {
  if (lenis || reduce()) return
  lenis = new Lenis({ duration: 1.15, easing: (t) => 1 - Math.pow(1 - t, 4), smoothWheel: true })
  lenis.on('scroll', ScrollTrigger.update)
  gsap.ticker.add((time) => lenis && lenis.raf(time * 1000))
  gsap.ticker.lagSmoothing(0)
}

// ---------- Header: solid after the hero, hides on the way down ----------
function header() {
  const el = document.querySelector('.site-header')
  if (!el) return
  ScrollTrigger.create({
    start: 'top -80',
    end: 'max',
    onUpdate: (self) => {
      el.classList.toggle('is-solid', self.scroll() > 80)
      if (!el.classList.contains('menu-open')) el.classList.toggle('is-hidden', self.direction === 1 && self.scroll() > 400)
    },
  })
}

function menu() {
  const el = document.querySelector('.site-header')
  const btn = el?.querySelector('.menu-btn')
  const panel = el?.querySelector('.menu-panel')
  if (!btn || btn.dataset.bound) return
  btn.dataset.bound = '1'
  const links = panel.querySelectorAll('li a, .menu-foot a')
  const set = (open) => {
    el.classList.toggle('menu-open', open)
    btn.setAttribute('aria-expanded', String(open))
    btn.querySelector('.menu-label').textContent = open ? 'Close' : 'Menu'
    if (open) {
      panel.hidden = false
      lenis?.stop()
      if (!reduce()) gsap.fromTo(links, { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.7, stagger: 0.05, ease: 'expo.out' })
    } else {
      lenis?.start()
      panel.hidden = true
    }
  }
  btn.addEventListener('click', () => set(btn.getAttribute('aria-expanded') !== 'true'))
  document.addEventListener('keydown', (e) => e.key === 'Escape' && el.classList.contains('menu-open') && set(false))
  document.addEventListener('astro:before-preparation', () => el.classList.contains('menu-open') && set(false))
}

function markCurrent() {
  // Works with clean URLs (/shop) and with file names (shop.html, home.html).
  const norm = (path) => {
    const p = path.replace(/\.html$/, '').replace(/\/(index|home)$/, '/').replace(/\/$/, '')
    const at = p.lastIndexOf('/products/')
    if (at >= 0) return p.slice(at)
    return '/' + (p.split('/').pop() || '')
  }
  const here = norm(location.pathname)
  document.querySelectorAll('[data-nav]').forEach((a) => {
    const target = norm(new URL(a.href, location.href).pathname)
    const on = target === '/' ? here === '/' : here === target || (target === '/shop' && here.startsWith('/products'))
    on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')
  })
}

// ---------- Split headings into masked words ----------
function split(el) {
  if (el.dataset.splitDone) return el.querySelectorAll('.w-in')
  const words = el.textContent.trim().split(/\s+/)
  el.setAttribute('aria-label', el.textContent.trim())
  el.innerHTML = words.map((w) => `<span class="w" aria-hidden="true"><span class="w-in">${w}</span></span>`).join(' ')
  el.dataset.splitDone = '1'
  return el.querySelectorAll('.w-in')
}

function reveals() {
  document.querySelectorAll('[data-split]').forEach((el) => {
    if (el.closest('.hero')) return
    const words = split(el)
    gsap.from(words, { yPercent: 110, duration: 1.1, ease: 'expo.out', stagger: 0.04, scrollTrigger: { trigger: el, start: 'top 88%' } })
  })

  gsap.set('[data-reveal]', { opacity: 0, y: 40 })
  gsap.set('.card[data-reveal]', { rotationX: 22, transformPerspective: 900, transformOrigin: '50% 100%' })
  ScrollTrigger.batch('[data-reveal]', {
    start: 'top 92%',
    onEnter: (batch) => gsap.to(batch, { opacity: 1, y: 0, rotationX: 0, duration: 1.1, ease: 'expo.out', stagger: 0.08, overwrite: true }),
  })

  document.querySelectorAll('[data-draw]').forEach((svg) => {
    const paths = svg.querySelectorAll('path, circle')
    paths.forEach((p) => {
      const len = p.getTotalLength ? p.getTotalLength() : 200
      gsap.set(p, { strokeDasharray: len, strokeDashoffset: len })
    })
    gsap.to(paths, { strokeDashoffset: 0, duration: 1.6, ease: 'power2.inOut', stagger: 0.08, scrollTrigger: { trigger: svg, start: 'top 92%' } })
  })

  // Images ease in from a slight zoom as they arrive.
  gsap.utils.toArray('[data-parallax]').forEach((el) => {
    gsap.fromTo(el, { yPercent: -6 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } })
  })
}

// ---------- Home: the boutique hero ----------
// The facade settles into place, the lettering rises, and the butterflies wander
// across it for as long as the page is open.
function hero(calm = false) {
  const hero = document.querySelector('.hero-facade')
  if (!hero) return
  const stage = hero.querySelector('[data-facade-stage]'), door = hero.querySelector('.hero-door')
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } })
  tl.from(stage, { scale: 1.14, duration: 2.6 }, 0)
    .from(hero.querySelector('.hero-mono'), { scale: 0.6, opacity: 0, rotation: -12, duration: 1.6 }, 0.1)
    .from(hero.querySelector('.hero-letters'), { y: 30, opacity: 0, duration: 1.4 }, 0.35)
    .from(hero.querySelectorAll('[data-intro]'), { y: 24, opacity: 0, duration: 1, stagger: 0.12 }, 0.9)
  if (!calm) gsap.to(stage, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } })

  // Each butterfly has five poses. It picks the one that matches where it is
  // heading, and faces us while it rests. The flying poses load after the page.
  // Most keep to their own patch beside the doors (on phones, the corners above the
  // arch). Now and then the first one drifts slowly across "Lymira" without stopping,
  // and the second may rest for a moment on top of the monogram. None ever goes near
  // the description or the buttons. Phones keep two; reduce motion keeps them still.
  const flies = gsap.utils.toArray('.butterfly', hero).filter((el) => getComputedStyle(el).display !== 'none')
  let alive = true
  if (!calm) hero.querySelectorAll('.butterfly img[data-src]').forEach((img) => { img.src = img.dataset.src })
  const setPose = (el, pose) => {
    const img = el.querySelector(`[data-pose-img="${pose}"]`)
    if (img?.complete && img.naturalWidth) el.dataset.pose = pose
  }
  const box = () => hero.getBoundingClientRect()
  const rel = (el) => { const h = box(), r = el.getBoundingClientRect(); return { l: r.left - h.left, r: r.right - h.left, t: r.top - h.top, b: r.bottom - h.top, w: r.width, h: r.height } }
  // A butterfly's x/y moves its box's top-left corner (less its CSS margin).
  const size = () => flies[0]?.offsetWidth || 40
  const margin = () => parseFloat(getComputedStyle(flies[0]).marginLeft) || 0
  const at = (cx, cy) => { const bw = size(), m = margin(); return [cx - bw / 2 - m, cy - bw / 2 - m] }
  // Zones for the centre of a butterfly, [x0, y0, x1, y1].
  const zones = () => {
    const h = box(), d = rel(door), bw = size()
    const W = h.width, L = d.l, R = d.r, T = d.t, B = d.b
    if (L > bw * 2.2) {
      const mid = T + (B - T) * 0.48
      return [
        [bw * 0.7, T + bw * 0.3, L - bw * 0.8, mid], [R + bw * 0.8, T + bw * 0.3, W - bw * 0.7, mid],
        [bw * 0.7, mid, L - bw * 0.8, B - bw * 0.6], [R + bw * 0.8, mid, W - bw * 0.7, B - bw * 0.6],
      ]
    }
    const dw = d.w
    return [
      [Math.max(bw * 0.55, L + dw * 0.03 + bw / 2), T + bw * 0.1, L + dw * 0.15 + bw / 2, T + dw * 0.05 + bw / 2],
      [R - dw * 0.15 - bw / 2, T + bw * 0.1, Math.min(W - bw * 0.55, R - dw * 0.03 - bw / 2), T + dw * 0.05 + bw / 2],
    ]
  }
  const side = (i) => (i % 2 ? 1 : 0) // even: left patches, odd: right
  const home = new Map() // butterfly -> its zone index
  const inZone = (z) => { const [x0, y0, x1, y1] = z; return [gsap.utils.random(x0, Math.max(x0, x1)), gsap.utils.random(y0, Math.max(y0, y1))] }
  const zoneOf = (i) => { const z = zones(); return z[(home.get(i) ?? i) % z.length] }

  // Fly in a straight line to (cx, cy), picking the pose that matches the heading.
  const fly = (el, cx, cy, duration, opts = {}) => {
    const [x, y] = at(cx, cy)
    const dx = x - gsap.getProperty(el, 'x'), dy = y - gsap.getProperty(el, 'y')
    const slope = (Math.atan2(-dy, Math.abs(dx)) * 180) / Math.PI
    const climbing = slope > 28
    setPose(el, dx > 0 ? (climbing ? 'climb' : 'right') : climbing ? 'diagonal' : 'left')
    const tilt = gsap.utils.clamp(-20, 20, -(slope - (climbing ? 40 : 0))) * (dx > 0 ? 1 : -1)
    return gsap.timeline({ onComplete: opts.onComplete })
      .to(el, { rotation: tilt, duration: 0.5, ease: 'sine.out' }, 0)
      .to(el, { x, y, duration, ease: opts.ease || 'sine.inOut' }, 0)
  }
  const restThen = (el, seconds, next) => {
    el.dataset.pose = 'front'
    gsap.to(el, { rotation: 0, duration: 0.5 })
    gsap.delayedCall(seconds, () => alive && next())
  }
  const wander = (el, i) => {
    if (!alive) return
    const [cx, cy] = inZone(zoneOf(i))
    fly(el, cx, cy, gsap.utils.random(3.5, 6), { onComplete: () => restThen(el, gsap.utils.random(0.8, 2.6), () => next(el, i)) })
  }
  // The first butterfly: a slow pass across the top of "Lymira", to the other side.
  const cross = (el, i) => {
    const L = rel(hero.querySelector('.hero-letters img')), bw = size()
    const from = side(home.get(i) ?? i), to = 1 - from
    const y = L.t + L.h * gsap.utils.random(0.17, 0.33)
    const xs = [L.l - bw * 0.7, L.r + bw * 0.7]
    const tl = gsap.timeline({ onComplete: () => { home.set(i, (home.get(i) ?? i) ^ 1); wander(el, i) } })
    tl.add(fly(el, xs[from], y, 2.6))
      .add(() => fly(el, xs[to], y + gsap.utils.random(-8, 8), gsap.utils.random(5.5, 7), { ease: 'none' }))
      .to({}, { duration: 6.2 })
  }
  // The second butterfly: a short rest on top of the monogram, approached from above.
  const perch = (el, i) => {
    const M = rel(hero.querySelector('.hero-mono')), bw = size()
    const up = Math.max(M.t - bw * 1.1, bw * 0.6)
    const sx = side(home.get(i) ?? i) ? M.r + bw * 1.2 : M.l - bw * 1.2
    fly(el, sx, up, 2.4, { onComplete: () =>
      fly(el, M.l + M.w / 2, M.t - bw * 0.32, 1.8, { ease: 'sine.out', onComplete: () => {
        el.dataset.pose = 'front'; gsap.to(el, { rotation: -4, duration: 0.5 })
        const breath = gsap.to(el, { scaleY: '-=0.06', duration: 0.6, yoyo: true, repeat: -1, ease: 'sine.inOut' })
        gsap.delayedCall(gsap.utils.random(2.5, 4), () => { breath.kill(); gsap.set(el, { scaleY: gsap.getProperty(el, 'scaleX') }); if (alive) fly(el, sx, up, 1.8, { onComplete: () => wander(el, i) }) })
      } }) })
  }
  const last = new Map()
  const next = (el, i) => {
    if (!alive) return
    const now = performance.now() / 1000, since = now - (last.get(i) ?? now - 6)
    const visible = hero.getBoundingClientRect().bottom > 0 && document.visibilityState === 'visible'
    if (visible && i === 0 && since > gsap.utils.random(9, 15)) { last.set(i, now); return cross(el, i) }
    if (visible && i === 1 && since > gsap.utils.random(11, 18)) { last.set(i, now); return perch(el, i) }
    wander(el, i)
  }

  flies.forEach((el, i) => {
    home.set(i, i)
    const [cx, cy] = inZone(zoneOf(i)), [x, y] = at(cx, cy)
    gsap.set(el, { x, y, scale: i < 2 ? 1 : gsap.utils.random(0.8, 1.1) })
    if (calm) return
    gsap.from(el, { opacity: 0, duration: 1.5, delay: 0.8 + i * 0.2 })
    last.set(i, performance.now() / 1000 - (i === 0 ? 4 : 5))
    gsap.delayedCall(gsap.utils.random(0, 1.5), () => wander(el, i))
  })
  // Still butterflies (reduce motion) move to their patches when the screen size changes;
  // moving ones pick up the new patches on their next flight.
  const onResize = () => { if (calm) flies.forEach((el, i) => { const [x, y] = at(...inZone(zoneOf(i))); gsap.set(el, { x, y }) }) }
  window.addEventListener('resize', onResize)
  extras.push({ destroy: () => { alive = false; gsap.killTweensOf(flies); window.removeEventListener('resize', onResize) } })
}

// A walking gait for a cut-out figure: she rises and settles with each step and
// her dress swings from side to side. Returns the tween so it can be stopped.
function walk(img, stepSeconds = 0.42) {
  return gsap.timeline({ repeat: -1, defaults: { ease: 'sine.inOut', duration: stepSeconds } })
    .to(img, { yPercent: -1.6, rotation: 1.4, skewX: -1.2 })
    .to(img, { yPercent: 0, rotation: 0, skewX: 0 })
    .to(img, { yPercent: -1.6, rotation: -1.4, skewX: 1.2 })
    .to(img, { yPercent: 0, rotation: 0, skewX: 0 })
}

// ---------- Home: the girl at the shop door ----------
// As the scene scrolls into view she walks up to the doors. Tapping it opens the
// doors, she walks inside, and the shop page fades in.
function doorway(calm = false) {
  const link = document.querySelector('.door-scene')
  if (!link) return
  const stage = link.querySelector('.door-stage'), girl = link.querySelector('.door-girl'), body = girl.querySelector('img')
  const inside = link.querySelector('.door-inside'), flash = document.querySelector('.door-flash'), cta = link.querySelector('.door-cta')
  let going = false
  const gait = walk(body).pause()
  if (!calm) {
    gsap.fromTo(girl, { scale: 1.34, yPercent: 9 }, {
      scale: 1, yPercent: 0, ease: 'none',
      scrollTrigger: {
        trigger: link, start: 'top 80%', end: 'center 55%', scrub: 0.8,
        onUpdate: (self) => { // her steps follow the scroll, so she only walks while the page moves
          if (going) return
          gait.time((self.progress * 9 * 0.42) % gait.duration())
        },
      },
    })
    gsap.fromTo(stage, { scale: 1 }, { scale: 1.1, ease: 'none', scrollTrigger: { trigger: link, start: 'top 85%', end: 'bottom 30%', scrub: 0.6 } })
  }
  const enter = (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || going) return
    e.preventDefault()
    going = true
    lenis?.stop()
    gait.time(0).play()
    gsap.timeline({ onComplete: () => { lenis?.start(); navigate(link.getAttribute('href')) } })
      .to(cta, { autoAlpha: 0, duration: 0.3 }, 0)
      .to(girl, { scale: 1, yPercent: 0, duration: 0.3, overwrite: true }, 0)
      .to(inside, { opacity: 1, duration: 0.5 }, 0.1)
      .to(link.querySelector('.leaf-l'), { rotationY: 78, duration: 1.3, ease: 'power2.inOut' }, 0.1)
      .to(link.querySelector('.leaf-r'), { rotationY: -78, duration: 1.3, ease: 'power2.inOut' }, 0.1)
      .to(girl, { xPercent: 30, yPercent: -7, scale: 0.74, duration: 2.1, ease: 'power1.inOut' }, 0.5)
      .to(girl, { opacity: 0, duration: 0.6, ease: 'power1.in' }, 2.0)
      .to(stage, { scale: 1.9, duration: 1.6, ease: 'power2.in', overwrite: true }, 1.3)
      .to(flash, { autoAlpha: 1, duration: 0.8, ease: 'power1.in' }, 2.0)
  }
  link.addEventListener('click', enter)
  extras.push({ destroy: () => { gait.kill(); link.removeEventListener('click', enter); gsap.set(flash, { autoAlpha: 0 }) } })
}

// ---------- Butterflies outside the hero ----------
// Shared helpers. A butterfly has five poses (front = resting, right, left,
// climb = climbing right, diagonal = climbing left); its flying poses load on
// first use. Wings "breathe" while it rests by squeezing the picture sideways.
const wake = (el) => el.querySelectorAll('img[data-src]').forEach((i) => { if (!i.getAttribute('src')) i.src = i.dataset.src })
const showPose = (el, p) => {
  const img = el.querySelector(`[data-pose-img="${p}"]`)
  if (p === 'front' || (img?.complete && img.naturalWidth)) el.dataset.pose = p
}
const headingPose = (dx, dy) => {
  const climbing = -dy > Math.abs(dx) * 0.55
  return dx >= 0 ? (climbing ? 'climb' : 'right') : climbing ? 'diagonal' : 'left'
}
const breathe = (el, slow = 1) => gsap.fromTo(el.querySelector('.bf-wings'), { scaleX: 1 }, { scaleX: 0.68, duration: 1.1 * slow, ease: 'sine.inOut', yoyo: true, repeat: -1 })
const still = (el) => { gsap.killTweensOf(el.querySelector('.bf-wings')); gsap.set(el.querySelector('.bf-wings'), { scaleX: 1 }) }
// A soft curved flight. `to` may be a function, for a target that moves while it flies.
function flight(el, to, { duration = 4, onComplete } = {}) {
  still(el)
  const fx = gsap.getProperty(el, 'x'), fy = gsap.getProperty(el, 'y')
  const end = typeof to === 'function' ? to() : to
  const dx = end.x - fx, dy = end.y - fy
  const cx = fx + dx / 2 - dy * 0.22, cy = fy + dy / 2 - Math.abs(dx) * 0.18
  showPose(el, headingPose(dx, dy))
  const st = { t: 0 }
  return gsap.to(st, {
    t: 1, duration, ease: 'sine.inOut',
    onUpdate() {
      const t = st.t, u = 1 - t, e = typeof to === 'function' ? to() : end
      gsap.set(el, { x: u * u * fx + 2 * u * t * cx + t * t * e.x, y: u * u * fy + 2 * u * t * cy + t * t * e.y, rotation: Math.sin(t * Math.PI * 3) * 4 })
    },
    onComplete() { gsap.set(el, { rotation: 0 }); onComplete?.() },
  })
}
const small = () => window.matchMedia('(max-width: 40rem)').matches

// Home: one dusty-rose butterfly leaves the hero as the visitor scrolls, flutters
// down the side of the page and lands on the wax seal, breathing slowly beside
// "Tap the seal to open". Tapping the seal sends it off before the seal cracks.
const guideState = { el: null, landed: false }
function guide(calm = false) {
  const box = document.querySelector('[data-envelope]')
  const el = box?.querySelector('.bf-guide'), perch = box?.querySelector('.si-perch'), env = box?.querySelector('.si-env')
  guideState.el = el; guideState.landed = false
  if (!el) return
  const land = () => {
    perch.appendChild(el)
    el.classList.add('is-landed')
    gsap.set(el, { x: 0, y: 0, xPercent: -50, yPercent: -78, rotation: 0 })
    showPose(el, 'front')
    guideState.landed = true
    if (!calm) breathe(el, 1.3)
  }
  if (calm) { land(); return }
  wake(el)
  let mode = 'waiting', hover = null, alive = true
  const vw = () => window.innerWidth, vh = () => window.innerHeight
  const side = () => (small() ? 14 : Math.max(40, (vw() - Math.min(vw() * 0.9, 640)) / 4))
  const hoverAt = () => ({ x: vw() - side() + gsap.utils.random(-side() * 0.4, side() * 0.4), y: vh() * gsap.utils.random(0.28, 0.66) })
  const drift = () => {
    if (!alive || mode !== 'side') return
    hover = flight(el, hoverAt(), { duration: gsap.utils.random(3.5, 5.5), onComplete: () => { showPose(el, 'front'); breathe(el, 0.6); gsap.delayedCall(gsap.utils.random(0.8, 1.8), drift) } })
  }
  const breakAway = () => {
    if (mode !== 'waiting') return
    mode = 'side'
    const twin = [...document.querySelectorAll('.hero-facade .butterfly')].find((b) => b.querySelector('img[src*="dusty-rose"]'))
    const r = twin?.getBoundingClientRect()
    const start = r && r.bottom > 0 ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : { x: vw() * 0.5, y: -40 }
    if (twin) gsap.to(twin, { autoAlpha: 0, duration: 0.25 })
    gsap.set(el, { x: start.x, y: start.y, xPercent: -50, yPercent: -50, visibility: 'visible' })
    drift()
  }
  const toSeal = () => {
    if (mode === 'landing' || mode === 'landed') return
    if (mode === 'waiting') breakAway()
    mode = 'landing'
    hover?.kill(); gsap.killTweensOf(el)
    const seal = () => { const r = perch.getBoundingClientRect(); return { x: r.left, y: r.top } }
    flight(el, seal, { duration: 2.4, onComplete: () => { mode = 'landed'; land() } })
  }
  ScrollTrigger.create({ trigger: '.hero-facade', start: 'top top', end: 'bottom top', onUpdate: (self) => { if (self.progress > 0.3 && self.direction === 1) breakAway() } })
  ScrollTrigger.create({ trigger: env, start: 'top 78%', onEnter: toSeal })
  extras.push({ destroy: () => { alive = false; hover?.kill(); gsap.killTweensOf(el) } })
}
// Called when the seal is tapped: the guide lifts off and leaves. Returns the head start it needs.
function guideLeaves() {
  const el = guideState.el
  if (!el || reduce()) return 0
  still(el)
  gsap.killTweensOf(el)
  if (!el.classList.contains('is-landed')) { gsap.to(el, { autoAlpha: 0, duration: 0.4 }); return 0.2 }
  showPose(el, 'climb')
  gsap.to(el, { x: window.innerWidth * 0.5, y: -window.innerHeight * 0.6, rotation: -10, duration: 1.3, ease: 'power1.in' })
  gsap.to(el, { autoAlpha: 0, duration: 0.5, delay: 0.8 })
  return 0.6
}

// Wander inside a box, only while the box is on screen. `area` returns the target box
// in the container's own pixels: [x0, y0, x1, y1].
function drifter(el, container, area, { calm = false, rest = [0.5, 0.2], gate = () => true } = {}) {
  const W = () => container.offsetWidth, H = () => container.offsetHeight
  const place = () => gsap.set(el, { x: rest[0] * W(), y: rest[1] * H(), xPercent: -50, yPercent: -50 })
  place()
  if (calm) return
  wake(el)
  let on = false, busy = false, call = null
  const next = () => {
    busy = false
    if (!on || !gate()) { el.style.visibility = gate() ? '' : 'hidden'; return }
    el.style.visibility = ''
    busy = true
    const [x0, y0, x1, y1] = area()
    flight(el, { x: gsap.utils.random(x0, x1), y: gsap.utils.random(y0, y1) }, {
      duration: gsap.utils.random(4.5, 7.5) * (small() ? 1.2 : 1),
      onComplete: () => { showPose(el, 'front'); breathe(el, 0.7); call = gsap.delayedCall(gsap.utils.random(1.2, 3), next) },
    })
  }
  ScrollTrigger.create({ trigger: container, start: 'top bottom', end: 'bottom top', onToggle: (self) => { on = self.isActive; if (on && !busy) next() } })
  extras.push({ destroy: () => { on = false; call?.kill(); gsap.killTweensOf(el); still(el) } })
}

// Home, shop door: lavender rests on the door handle; powder-blue (and on wider
// screens butter-yellow) drift around the entrance.
let envOnScreen = false
function doorFlies(calm = false) {
  const box = document.querySelector('.door-flies')
  if (!box) return
  const W = () => box.offsetWidth, H = () => box.offsetHeight
  const resting = box.querySelector('.bf-rest')
  gsap.set(resting, { x: 0.524 * W(), y: 0.602 * H(), xPercent: -50, yPercent: -82, rotation: -8 })
  if (!calm) ScrollTrigger.create({ trigger: box, start: 'top bottom', end: 'bottom top', onToggle: (s) => { s.isActive ? breathe(resting, 1.5) : still(resting) } })
  const env = document.querySelector('[data-envelope] .si-env')
  if (env) ScrollTrigger.create({ trigger: env, start: 'top bottom', end: 'bottom top', onToggle: (s) => { envOnScreen = s.isActive } })
  const [blue, yellow] = box.querySelectorAll('.bf-drift')
  const upper = () => [0.18 * W(), 0.12 * H(), 0.82 * W(), 0.48 * H()]
  drifter(blue, box, upper, { calm, rest: [0.3, 0.2] })
  drifter(yellow, box, upper, { calm, rest: [0.72, 0.16], gate: () => !small() && !envOnScreen })
  // When the visitor steps inside, the resting butterfly flies off first.
  const link = box.closest('.door-scene')
  const off = (e) => {
    if (calm || e.metaKey || e.ctrlKey || e.shiftKey) return
    still(resting); wake(resting); showPose(resting, 'climb')
    gsap.to(resting, { x: W() * 0.95, y: -H() * 0.1, duration: 1.6, ease: 'power1.in' })
  }
  link?.addEventListener('click', off)
  extras.push({ destroy: () => { link?.removeEventListener('click', off); still(resting) } })
}

// Story page: two small butterflies keep near the story card, at its edges; a third
// (blush pink) flies in and lands on the top corner of the RSVP card.
function storyFlies(calm = false) {
  const box = document.querySelector('.story-flies')
  if (!box) return
  const card = document.querySelector('.si-dcard')
  const [a, b] = box.querySelectorAll('.bf-drift')
  const W = () => box.offsetWidth
  // Side bands beside the card's text: the card's own frame on phones, the margins on wider screens.
  const band = (right) => () => {
    const cw = card.offsetWidth, m = (W() - cw) / 2
    const inner = small() ? W() * 0.035 : Math.min(m * 0.5, 120)
    const x = right ? W() - m + (small() ? -inner : inner * 0.3) : m - (small() ? -inner : inner * 0.3)
    const top = box.getBoundingClientRect().top + window.scrollY
    const yMid = window.scrollY + window.innerHeight * 0.5 - top
    const y0 = gsap.utils.clamp(40, card.offsetHeight, yMid - window.innerHeight * 0.3)
    const y1 = gsap.utils.clamp(80, card.offsetHeight + 200, yMid + window.innerHeight * 0.3)
    const spread = small() ? 4 : Math.max(16, inner)
    return [x - spread, y0, x + spread, y1]
  }
  drifter(a, box, band(false), { calm, rest: [0.06, 0.06] })
  drifter(b, box, band(true), { calm, rest: [0.94, 0.12] })
  const perched = document.querySelector('.bf-perch-rsvp')
  if (!perched) return
  gsap.set(perched, { rotation: 18 })
  if (calm) return
  wake(perched)
  gsap.set(perched, { autoAlpha: 0 })
  ScrollTrigger.create({
    trigger: perched.parentElement, start: 'top 75%', once: true,
    onEnter: () => {
      gsap.set(perched, { x: 160, y: -140, autoAlpha: 1, rotation: 0 })
      flight(perched, { x: 0, y: 0 }, { duration: 2.6, onComplete: () => { showPose(perched, 'front'); gsap.to(perched, { rotation: 18, duration: 0.6 }); breathe(perched, 1.4) } })
    },
  })
}

// ---------- Home: Yuri's envelope ----------
// The envelope never turns over. Tapping the seal: the butterfly lifts off, the seal
// cracks and its halves fall away, the flap lifts from the seal (hinged at the top),
// the top of the story card rises out, and the story page opens.
function homeEnvelope() {
  const box = document.querySelector('[data-envelope]')
  if (!box) return
  const env = box.querySelector('.si-env'), seal = box.querySelector('.si-seal'), flap = box.querySelector('.si-flap')
  const peek = box.querySelector('.si-peek'), halves = seal.querySelectorAll('.si-half'), go = box.querySelector('[data-envelope-go]')
  let tl = null
  const open = () => {
    if (box.classList.contains('is-open')) return
    box.classList.add('is-open')
    seal.style.animation = 'none'
    const slow = reduce() ? 0.6 : 1
    const head = guideLeaves()
    // Centre the envelope a little low on the screen so the card has room to rise.
    const top = env.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.42
    lenis ? lenis.scrollTo(Math.max(0, top), { duration: 0.9 }) : window.scrollTo({ top: Math.max(0, top), behavior: reduce() ? 'auto' : 'smooth' })
    // 1. The seal cracks and its halves fall away. 2. The flap folds up and back on its
    // top edge (the envelope's own perspective gives the depth). 3. The card rises out.
    const flapAt = 0.12 + 0.55 * slow, flapFor = 0.8 * slow
    tl = gsap.timeline({ delay: head, onComplete: () => navigate(go.getAttribute('href')) })
    tl.to(seal, { scale: 1.04, duration: 0.12, ease: 'power1.out' })
      .to(halves[0], { xPercent: -30, yPercent: 160, rotation: -22, opacity: 0, duration: 0.55 * slow, ease: 'power2.in' }, 0.12)
      .to(halves[1], { xPercent: 30, yPercent: 160, rotation: 22, opacity: 0, duration: 0.55 * slow, ease: 'power2.in' }, 0.12)
      .to(box.querySelectorAll('.si-tap, .si-cordially, .si-to'), { opacity: 0, duration: 0.4 }, 0.2)
      .set(seal, { visibility: 'hidden' }, flapAt)
      // the open flap reaches up over the heading, so the photo and heading step back
      .to(box.closest('.yuri-hello')?.querySelectorAll(':scope > :not(.home-env)') ?? [], { opacity: 0, duration: 0.5 }, flapAt)
      .set(peek, { visibility: 'visible' }, flapAt)
      .fromTo(flap, { rotationX: 0 }, {
        rotationX: 170, duration: flapFor, ease: 'power1.inOut',
        onUpdate() { flap.classList.toggle('is-up', gsap.getProperty(flap, 'rotationX') > 90) },
      }, flapAt)
      .to(peek, { y: () => -env.offsetHeight * 0.36, duration: 1 * slow, ease: 'power2.inOut' }, flapAt + flapFor + 0.05)
      .to({}, { duration: 0.35 })
  }
  seal.addEventListener('click', open)
  extras.push({ destroy: () => { tl?.kill(); seal.removeEventListener('click', open) } })
}

// ---------- Our Story: the countdown and the RSVP ----------
function storyPage() {
  const root = document.querySelector('[data-invite]')
  if (!root) return

  // The countdown, and the pocket watch telling the real time.
  const start = new Date(root.dataset.founded + 'T00:00:00').getTime()
  const f = { d: root.querySelector('[data-days]'), h: root.querySelector('[data-hours]'), m: root.querySelector('[data-mins]'), s: root.querySelector('[data-secs]') }
  const hand = (k) => root.querySelector(`[data-hand="${k}"]`)
  const hands = { h: hand('h'), m: hand('m'), s: hand('s') }
  const tick = () => {
    let t = Math.max(0, Math.floor((Date.now() - start) / 1000))
    f.d.textContent = Math.floor(t / 86400); t %= 86400
    f.h.textContent = String(Math.floor(t / 3600)).padStart(2, '0'); t %= 3600
    f.m.textContent = String(Math.floor(t / 60)).padStart(2, '0'); f.s.textContent = String(t % 60).padStart(2, '0')
    const now = new Date(), sec = now.getSeconds(), min = now.getMinutes() + sec / 60, hr = (now.getHours() % 12) + min / 60
    hands.h?.setAttribute('transform', `rotate(${hr * 30})`)
    hands.m?.setAttribute('transform', `rotate(${min * 6})`)
    hands.s?.setAttribute('transform', `rotate(${sec * 6})`)
  }
  tick()
  const timer = setInterval(tick, 1000)

  // The RSVP card: one choice. "Contact me" writes the message out on WhatsApp;
  // "Shop the collection" goes to the shop (the form's own link).
  const form = root.querySelector('[data-rsvp]')
  const note = root.querySelector('[data-rsvp-note]'), fallback = root.querySelector('[data-rsvp-fallback]'), link = root.querySelector('[data-rsvp-link]')
  const choices = form.querySelector('.si-choices')
  const say = (text, alert = false) => { note.textContent = text; note.classList.toggle('is-alert', alert) }
  const clear = () => { form.querySelectorAll('.is-missing').forEach((x) => x.classList.remove('is-missing')); say('') }
  const send = (e) => {
    e.preventDefault()
    clear()
    fallback.hidden = true
    const d = new FormData(form)
    const choice = d.get('reply')
    if (!choice) { choices.classList.add('is-missing'); say('Please choose one option.', true); return }
    if (choice === 'shop') { navigate(form.getAttribute('action')); return }
    const name = String(d.get('name') || '').trim(), what = String(d.get('occasion') || '').trim(), when = String(d.get('date') || '').trim()
    if (!name || !what) {
      const missing = form.querySelector(!name ? '.l1' : '.l2')
      missing.classList.add('is-missing'); missing.focus()
      say(!name ? 'Please write your name first.' : 'Please tell me what we’re celebrating.', true)
      return
    }
    say('Opening WhatsApp…')
    const text = `Hello Yuri, I’m ${name}. I’m celebrating ${what}${when ? ` on ${when}` : ''} and I’d love you to design my invitation.`
    const url = `${root.dataset.whatsapp}?text=${encodeURIComponent(text)}`
    link.href = url
    openOutside(url, () => { fallback.hidden = false; say('') })
  }
  const changed = () => { choices.classList.remove('is-missing'); if (note.classList.contains('is-alert')) say('') }
  form.addEventListener('submit', send)
  form.addEventListener('change', changed)
  extras.push({ destroy: () => { clearInterval(timer); form.removeEventListener('submit', send); form.removeEventListener('change', changed) } })
}

// Open an outside link (WhatsApp) from a tap, wherever the site is shown.
// On a phone, going straight to the link hands over to the WhatsApp app. In a
// computer browser it opens in a new tab. Inside a preview frame (such as Claude's)
// it tries a new window, then the whole tab, and if the frame allows neither, it
// shows a plain link the visitor can tap.
function openOutside(url, failed) {
  const framed = (() => { try { return window.top !== window.self } catch { return true } })()
  const touch = matchMedia('(pointer: coarse)').matches
  if (!framed && touch) { window.location.href = url; return }
  let w = null
  try { w = window.open(url, '_blank') } catch { w = null }
  if (w) { try { w.opener = null } catch {} if (framed) setTimeout(() => { if (!document.hidden) failed() }, 2500); return }
  if (!framed) { window.location.href = url; return }
  try { window.top.location.href = url } catch {}
  // Still here and still on screen? The frame blocked both, so offer the plain link.
  setTimeout(() => { if (!document.hidden) failed() }, 1200)
}

// ---------- Shop: one painted room with eight doors ----------
function shopRoom(calm = false) {
  const room = document.querySelector('[data-room]')
  if (!room) return
  const scroller = document.querySelector('[data-room-scroll]'), hint = document.querySelector('[data-swipe-hint]')

  // Phones: open on the door wall, and let the hint fade after the first swipe.
  let auto = false, swiped = false
  const centre = () => {
    if (swiped || scroller.scrollWidth <= scroller.clientWidth + 2) return
    auto = true
    scroller.scrollLeft = room.offsetWidth * 0.499 - scroller.clientWidth / 2
    requestAnimationFrame(() => requestAnimationFrame(() => { auto = false }))
  }
  centre()
  const onScroll = () => { if (auto) return; swiped = true; hint?.classList.add('is-gone') }
  scroller.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', centre)

  // A door glows, lifts and swings open a little, then its page opens.
  let going = false
  const open = (e) => {
    const door = e.target.closest('.room-door')
    if (!door || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return
    e.preventDefault()
    if (going) return
    going = true
    door.classList.add('is-opening')
    gsap.delayedCall(calm ? 0 : 0.55, () => navigate(door.getAttribute('href')))
  }
  room.addEventListener('click', open)

  // Butterflies: one resting on the Bundles door handle, two drifting near the doors.
  // They fly below the plaques, so a name is never covered.
  const box = room.querySelector('.shop-flies')
  const W = () => box.offsetWidth, H = () => box.offsetHeight
  const resting = box.querySelector('.bf-handle')
  const perch = () => gsap.set(resting, { x: 0.649 * W(), y: 0.476 * H(), xPercent: -50, yPercent: -86, rotation: -6 })
  perch()
  window.addEventListener('resize', perch)
  if (!calm) ScrollTrigger.create({ trigger: room, start: 'top bottom', end: 'bottom top', onToggle: (t) => { t.isActive ? breathe(resting, 1.6) : still(resting) } })
  const zones = () => small()
    ? [[0.43, 0.2, 0.449, 0.55], [0.548, 0.2, 0.567, 0.55], [0.37, 0.79, 0.63, 0.86]]
    : [[0.27, 0.22, 0.315, 0.6], [0.68, 0.22, 0.725, 0.6], [0.37, 0.79, 0.63, 0.86], [0.43, 0.2, 0.449, 0.55], [0.548, 0.2, 0.567, 0.55]]
  const area = () => { const [x0, y0, x1, y1] = gsap.utils.random(zones()); return [x0 * W(), y0 * H(), x1 * W(), y1 * H()] }
  const [a, b] = box.querySelectorAll('.bf-drift')
  drifter(a, box, area, { calm, rest: [0.44, 0.82] })
  drifter(b, box, area, { calm, rest: [0.7, 0.3], gate: () => !small() })

  extras.push({ destroy: () => {
    scroller.removeEventListener('scroll', onScroll); window.removeEventListener('resize', centre); window.removeEventListener('resize', perch)
    room.removeEventListener('click', open); still(resting)
  } })
}

// ---------- Tailor-made: two faint butterflies drift near the open doors ----------
function studioFlies(calm = false) {
  const stage = document.querySelector('[data-tm-stage]')
  if (!stage) return
  const box = stage.querySelector('.tm-flies')
  const W = () => box.offsetWidth, H = () => box.offsetHeight
  // Either side of the doorway, above the desk, and in the arch: inside the part a phone still shows.
  const zones = [[0.36, 0.14, 0.42, 0.4], [0.6, 0.14, 0.66, 0.4], [0.44, 0.1, 0.58, 0.2]]
  const area = () => { const [x0, y0, x1, y1] = gsap.utils.random(zones); return [x0 * W(), y0 * H(), x1 * W(), y1 * H()] }
  const [a, b] = box.querySelectorAll('.bf-drift')
  drifter(a, box, area, { calm, rest: [0.39, 0.22] })
  drifter(b, box, area, { calm, rest: [0.63, 0.3] })
}

// ---------- Floral pages: two or three faint butterflies ----------
// They wander in the open space of the screen the visitor is looking at, and only
// ever settle where nothing sits underneath: no words, buttons, links or pictures.
const BUSY = 'a, button, img, video, picture, svg, canvas, iframe, input, textarea, select, label, h1, h2, h3, h4, h5, h6, p, li, dt, dd, blockquote, figcaption, table, .btn, .chip, .card, .slot, .shelf-pill, .contact-card, .tier, .back-tag-row, .site-header'
function clearAt(x, y) {
  const el = document.elementFromPoint(x, y)
  if (!el) return false
  if (el.closest(BUSY)) return false
  // Any loose words directly inside the element under the point also count as text.
  return ![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())
}
// Clear all round, with a margin of about one butterfly; points off the screen don't count.
function roomAt(x, y, size) {
  const vw = document.documentElement.clientWidth, a = size * 0.45, b = size * (small() ? 0.6 : 1.1)
  const pts = [[0, 0], [-a, -a], [a, -a], [-a, a], [a, a], [-b, 0], [b, 0], [0, -b], [0, b], [-b, -b], [b, -b], [-b, b], [b, b]]
  return pts.every(([dx, dy]) => x + dx < 0 || x + dx > vw - 1 || clearAt(x + dx, y + dy))
}
function freeSpot(size, avoid = []) {
  const vw = document.documentElement.clientWidth, vh = window.innerHeight
  const top = (document.querySelector('.site-header')?.getBoundingClientRect().bottom ?? 0) + 16
  for (let i = 0; i < 60; i++) {
    const edge = Math.random() < 0.65
    // Phones have narrow margins, so there a butterfly may perch half over the screen's edge.
    const side = small() ? 0.06 : 0.11, inset = small() ? size * 0.1 : size * 0.6
    const x = edge ? (Math.random() < 0.5 ? gsap.utils.random(inset, vw * side) : gsap.utils.random(vw * (1 - side), vw - inset)) : gsap.utils.random(size, vw - size)
    const y = gsap.utils.random(top + size, vh - size * 1.5)
    if (avoid.some(([ax, ay]) => Math.hypot(ax - x, ay - y) < size * 4)) continue
    if (roomAt(x, y, size)) return [x, y]
  }
  return null
}
function pageFlies(calm = false) {
  const box = document.querySelector('.page-flies')
  if (!box) return
  const flies = [...box.querySelectorAll('.bf-drift')].filter((el) => getComputedStyle(el).display !== 'none').slice(0, small() ? 2 : 3)
  const taken = new Map()
  const toBox = ([x, y]) => { const r = box.getBoundingClientRect(); return { x: x - r.left, y: y - r.top } }
  const spot = (el) => {
    const others = flies.filter((f) => f !== el).map((f) => taken.get(f)).filter(Boolean)
    const s = freeSpot(el.offsetWidth || 32, others)
    if (s) taken.set(el, s)
    return s
  }
  const settle = (el) => { const s = spot(el); if (s) { const p = toBox(s); gsap.set(el, { x: p.x, y: p.y, xPercent: -50, yPercent: -50, autoAlpha: 1 }) } else gsap.set(el, { autoAlpha: 0 }) }
  if (calm) {
    // Still: each one is set down once, in a clear spot, and stays there.
    const place = () => flies.forEach(settle)
    requestAnimationFrame(place)
    return
  }
  let alive = true
  const calls = []
  flies.forEach((el, i) => {
    wake(el)
    gsap.set(el, { autoAlpha: 0 })
    const next = () => {
      if (!alive) return
      const s = spot(el)
      if (!s) { calls.push(gsap.delayedCall(2, next)); return }
      const end = toBox(s)
      // Left far behind by the scroll: slip in from the nearer side of the screen.
      const r = el.getBoundingClientRect()
      if (r.bottom < -40 || r.top > window.innerHeight + 40 || gsap.getProperty(el, 'opacity') === 0) {
        const from = toBox([end.x < box.offsetWidth / 2 ? -40 : document.documentElement.clientWidth + 40, s[1] + gsap.utils.random(-80, 80)])
        gsap.set(el, { x: from.x, y: from.y, xPercent: -50, yPercent: -50, autoAlpha: 1 })
      }
      flight(el, end, {
        duration: gsap.utils.random(6, 9.5),
        onComplete: () => {
          // Something may have scrolled in underneath on the way: rest only if it is still clear.
          const c = el.getBoundingClientRect(), ok = freeSpotOk(c)
          showPose(el, 'front')
          if (ok) breathe(el, 0.8)
          calls.push(gsap.delayedCall(ok ? gsap.utils.random(2.5, 5) : 0.2, next))
        },
      })
    }
    calls.push(gsap.delayedCall(0.8 + i * 1.6, next))
  })
  extras.push({ destroy: () => { alive = false; calls.forEach((c) => c.kill()); flies.forEach((el) => { gsap.killTweensOf(el); still(el) }) } })
}
const freeSpotOk = (r) => roomAt(r.left + r.width / 2, r.top + r.height / 2, r.width)

// ---------- Contact: the post-room scene ----------
// Phones open centred on the phone booth, post box and rug, and can swipe sideways
// to the bicycle and the fountain. The hint fades after the first swipe.
function contactScene() {
  const scroller = document.querySelector('[data-ct-scroll]')
  if (!scroller) return
  const stage = scroller.querySelector('.ct-stage'), hint = document.querySelector('[data-ct-hint]')
  let auto = false, swiped = false
  const centre = () => {
    if (swiped || scroller.scrollWidth <= scroller.clientWidth + 2) return
    auto = true
    scroller.scrollLeft = stage.offsetWidth * 0.494 - scroller.clientWidth / 2
    requestAnimationFrame(() => requestAnimationFrame(() => { auto = false }))
  }
  centre()
  const onScroll = () => { if (auto) return; swiped = true; hint?.classList.add('is-gone') }
  scroller.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', centre)
  extras.push({ destroy: () => { scroller.removeEventListener('scroll', onScroll); window.removeEventListener('resize', centre) } })
}

// ---------- Home: statement that fills in word by word ----------
function statement() {
  document.querySelectorAll('[data-fill]').forEach((el) => {
    const words = split(el)
    gsap.fromTo(words, { opacity: 0.16 }, { opacity: 1, stagger: 0.1, ease: 'none', scrollTrigger: { trigger: el, start: 'top 80%', end: 'bottom 45%', scrub: true } })
  })
}

// ---------- Home: four worlds, pinned horizontal pan on wide screens ----------
function worlds() {
  const wrap = document.querySelector('.worlds')
  const track = wrap?.querySelector('.worlds-track')
  if (!track) return
  mm.add('(min-width: 960px)', () => {
    const distance = () => track.scrollWidth - window.innerWidth
    const pan = gsap.to(track, {
      x: () => -distance(),
      ease: 'none',
      scrollTrigger: { trigger: wrap, start: 'top top', end: () => `+=${distance()}`, pin: true, scrub: 1, invalidateOnRefresh: true },
    })
    track.querySelectorAll('.world-art').forEach((art) => {
      gsap.fromTo(art, { scale: 0.86, rotate: -2 }, { scale: 1, rotate: 0, ease: 'none', scrollTrigger: { trigger: art, containerAnimation: pan, start: 'left right', end: 'center center', scrub: true } })
    })
    const bar = wrap.querySelector('.worlds-progress span')
    if (bar) gsap.fromTo(bar, { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: wrap, start: 'top top', end: () => `+=${distance()}`, scrub: true } })
  })
}

// ---------- Home: invitation-website phones fan out ----------
function phones() {
  const row = document.querySelector('.phones')
  if (!row) return
  const items = row.querySelectorAll('.phone-item')
  mm.add('(min-width: 960px)', () => {
    const mid = (items.length - 1) / 2
    gsap.from(items, {
      x: (i, el) => (mid - i) * (el.offsetWidth * 0.9),
      y: (i) => Math.abs(mid - i) * 30,
      rotate: (i) => (i - mid) * 7,
      ease: 'none',
      scrollTrigger: { trigger: row, start: 'top 85%', end: 'top 30%', scrub: 1 },
    })
  })
  mm.add('(max-width: 959px)', () => {
    gsap.from(items, { y: 60, opacity: 0, duration: 1, stagger: 0.1, ease: 'expo.out', scrollTrigger: { trigger: row, start: 'top 85%' } })
  })
}

// ---------- Cards follow the pointer slightly ----------
function tilt() {
  if (!window.matchMedia('(hover: hover)').matches) return
  document.querySelectorAll('.card:not(.rail-card) .card-media, .show-card').forEach((el) => {
    const rx = gsap.quickTo(el, 'rotationX', { duration: 0.6, ease: 'power3' })
    const ry = gsap.quickTo(el, 'rotationY', { duration: 0.6, ease: 'power3' })
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect()
      ry(((e.clientX - r.left) / r.width - 0.5) * 8)
      rx(-((e.clientY - r.top) / r.height - 0.5) * 8)
    })
    el.addEventListener('pointerleave', () => { rx(0); ry(0) })
  })
}

function init() {
  markCurrent()
  menu()
  // A device set to reduce motion still gets the story: the butterflies (slower),
  // the girl walking to the doors and through them. Smooth scrolling, scroll
  // zooms and reveal effects are left out.
  if (reduce()) {
    document.documentElement.classList.add('no-motion')
    mm = gsap.matchMedia()
    ctx = gsap.context(() => {
      hero(true)
      storyPage()
      homeEnvelope()
      guide(true)
      doorway(true)
      doorFlies(true)
      storyFlies(true)
      shopRoom(true)
      studioFlies(true)
      pageFlies(true)
      contactScene(true)
    })
    return
  }
  startLenis()
  lenis?.scrollTo(0, { immediate: true })
  mm = gsap.matchMedia()
  ctx = gsap.context(() => {
    header()
    hero()
    statement()
    worlds()
    phones()
    storyPage()
    homeEnvelope()
    guide()
    doorway()
    doorFlies()
    storyFlies()
    shopRoom()
    studioFlies()
    pageFlies()
    contactScene()
    reveals()
    tilt()
  })
  // Fonts change line lengths, so measure again once they arrive.
  document.fonts?.ready.then(() => ScrollTrigger.refresh())
}

function teardown() {
  extras.forEach((e) => e.destroy())
  extras = []
  ctx?.revert()
  mm?.revert()
  ScrollTrigger.getAll().forEach((t) => t.kill())
  ctx = null
  mm = null
}

// ---------- The welcome gift ----------
// Shown once per visitor, a moment after their first page opens. Closing it, or
// claiming the gift, means it does not come back.
const GIFT_KEY = 'lymira-gift-seen'
const seen = () => { try { return localStorage.getItem(GIFT_KEY) === '1' } catch { return false } }
const remember = () => { try { localStorage.setItem(GIFT_KEY, '1') } catch {} }
// Product pages are left clear, so someone arriving from an ad sees the product first.
const onProduct = () => location.pathname.startsWith('/products/')
function gift() {
  const dlg = document.getElementById('gift-popup')
  if (!dlg) return
  offerGift(dlg)
  if (dlg.dataset.bound) return
  dlg.dataset.bound = '1'
  const close = () => { remember(); dlg.close() }
  dlg.addEventListener('close', () => { remember(); lenis?.start() })
  dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target.closest('[data-gift-close]')) close() })
  dlg.querySelector('[data-gift-claim]')?.addEventListener('click', () => setTimeout(close, 300))
  const form = dlg.querySelector('[data-gift-form]')
  form?.addEventListener('submit', async (e) => {
    e.preventDefault()
    const input = form.querySelector('input[type=email]'), msg = form.querySelector('.gift-msg'), btn = form.querySelector('button')
    if (!input.checkValidity()) { msg.textContent = 'Please check your email address, it looks incomplete.'; input.focus(); return }
    btn.disabled = true; msg.textContent = 'Sending…'
    try {
      await fetch(dlg.dataset.form, { method: 'POST', mode: 'no-cors', body: new FormData(form) })
      form.innerHTML = '<p class="gift-done">It’s on its way. Check your inbox (and your promotions folder) in the next few minutes.</p>'
      remember()
      setTimeout(() => dlg.close(), 4500)
    } catch {
      btn.disabled = false; msg.textContent = 'That didn’t go through. Please try again in a moment.'
    }
  })
}
function offerGift(dlg) {
  if (seen() || onProduct()) return
  setTimeout(() => {
    if (seen() || dlg.open || onProduct()) return
    lenis?.stop()
    dlg.showModal()
    if (!reduce()) gsap.fromTo(dlg.querySelector('.gift-card'), { y: 40, opacity: 0, scale: 0.96 }, { y: 0, opacity: 1, scale: 1, duration: 0.9, ease: 'expo.out' })
  }, 1600)
}

export function boot() {
  document.addEventListener('astro:page-load', gift)
  document.addEventListener('astro:page-load', init)
  document.addEventListener('astro:before-swap', teardown)
}
