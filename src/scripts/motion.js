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
  const field = hero
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } })
  tl.from(hero.querySelector('.facade-art'), { scale: 1.14, duration: 2.6 }, 0)
    .from(hero.querySelector('.hero-mono'), { scale: 0.6, opacity: 0, rotation: -12, duration: 1.6 }, 0.1)
    .from(hero.querySelectorAll('.hero-title span'), { yPercent: 60, opacity: 0, duration: 1.3, stagger: 0.12 }, 0.35)
    .from(hero.querySelector('.hero-made'), { y: 20, opacity: 0, duration: 1.1 }, 0.7)
    .from(hero.querySelectorAll('[data-intro]'), { y: 24, opacity: 0, duration: 1, stagger: 0.12 }, 0.9)
  if (!calm) gsap.to(hero.querySelector('.facade-art'), { yPercent: 8, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } })

  // Each butterfly has five poses. It picks the one that matches where it is
  // heading, and faces us while it rests. The flying poses load after the page.
  const flies = gsap.utils.toArray('.butterfly', hero)
  let alive = true
  hero.querySelectorAll('.butterfly img[data-src]').forEach((img) => { img.src = img.dataset.src })
  const setPose = (el, pose) => {
    const img = el.querySelector(`[data-pose-img="${pose}"]`)
    if (img?.complete && img.naturalWidth) el.dataset.pose = pose
  }
  const wander = (el, first) => {
    if (!alive) return
    const w = field.offsetWidth, h = field.offsetHeight
    const x = gsap.utils.random(-0.08, 1.02) * w, y = gsap.utils.random(0.1, 0.88) * h
    const dx = x - gsap.getProperty(el, 'x'), dy = y - gsap.getProperty(el, 'y')
    const rest = first ? gsap.utils.random(0, 1.5) : gsap.utils.random(0.6, 2.2)
    const slope = (Math.atan2(-dy, Math.abs(dx)) * 180) / Math.PI // above 0 means climbing
    const climbing = slope > 28
    const pose = dx > 0 ? (climbing ? 'climb' : 'right') : climbing ? 'diagonal' : 'left'
    const tilt = gsap.utils.clamp(-20, 20, -(slope - (climbing ? 40 : 0))) * (dx > 0 ? 1 : -1)
    gsap.delayedCall(rest, () => alive && setPose(el, pose))
    gsap.to(el, { rotation: tilt, duration: 0.6, ease: 'sine.out', delay: rest })
    gsap.to(el, {
      x, y, duration: gsap.utils.random(4, 7.5) * (calm ? 1.8 : 1), ease: 'sine.inOut', delay: rest,
      onComplete: () => { el.dataset.pose = 'front'; gsap.to(el, { rotation: 0, duration: 0.5 }); wander(el) },
    })
  }
  flies.forEach((el, i) => {
    gsap.set(el, { x: (i % 2 ? 1.05 : -0.08) * field.offsetWidth, y: gsap.utils.random(0.2, 0.7) * field.offsetHeight, scale: gsap.utils.random(0.75, 1.2) })
    gsap.from(el, { opacity: 0, duration: 1.5, delay: 0.8 + i * 0.2 })
    wander(el, true)
  })
  extras.push({ destroy: () => { alive = false; gsap.killTweensOf(flies) } })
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

// ---------- Our Story: Yuri's envelope ----------
// The envelope never turns over. Tapping the seal cracks it in two and the halves
// fall away; the flap lifts open from the seal, hinged at the top edge; the story
// card rises out of the pocket; then the envelope fades away below the card and the
// page settles on the top of the card.
function storyInvite() {
  const root = document.querySelector('[data-invite]')
  if (!root) return
  root.classList.add('js-invite')
  const env = root.querySelector('.si-env'), seal = root.querySelector('.si-seal'), flap = root.querySelector('.si-flap')
  const card = root.querySelector('.si-dcard'), slot = root.querySelector('.si-cardslot'), after = root.querySelector('.si-after')
  const halves = seal.querySelectorAll('.si-half')
  const layers = env.querySelectorAll('.si-env-back, .si-env-front, .si-flap')
  const fades = root.querySelectorAll('.si-gate, .si-tap')
  const scrollTo = (top, duration) => lenis ? lenis.scrollTo(top, { duration }) : window.scrollTo({ top, behavior: reduce() ? 'auto' : 'smooth' })
  const headerH = () => (document.querySelector('.site-header')?.getBoundingClientRect().height || 70) + 16
  let tl = null

  const open = () => {
    if (root.classList.contains('is-open')) return
    root.classList.add('is-open')
    seal.style.animation = 'none'
    seal.disabled = true
    const slow = reduce() ? 0.5 : 1

    // Where the card sits inside the envelope, in stage coordinates (scroll does not change these).
    const H = env.offsetHeight, W = env.offsetWidth
    const envTop = env.offsetTop, envBottom = envTop + H
    const cardTop = slot.offsetTop, cardH = card.offsetHeight, cardW = card.offsetWidth
    const s0 = Math.min(1, (W * 0.84) / cardW)
    const st = { y: envTop + H * 0.16 - cardTop, s: s0, clip: envBottom }
    const draw = () => {
      // Only the part of the card above the envelope's bottom edge shows until the envelope has gone.
      const visible = Math.max(0, Math.min(cardH, (st.clip - (cardTop + st.y)) / st.s))
      card.style.transform = `translateY(${st.y}px) scale(${st.s})`
      card.style.clipPath = `inset(0 0 ${cardH - visible}px 0)`
    }
    draw()

    // Bring the envelope down the screen a little so the card has room to rise.
    const room = env.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.42
    scrollTo(Math.max(0, room), 1.2 * slow)

    tl = gsap.timeline({ defaults: { ease: 'power2.inOut' } })
    // a) the seal cracks and the two halves fall away
    tl.to(seal, { scale: 1.04, duration: 0.12, ease: 'power1.out' })
      .to(halves[0], { xPercent: -26, yPercent: 70, rotation: -16, opacity: 0, duration: 0.5 * slow, ease: 'power2.in' }, 0.12)
      .to(halves[1], { xPercent: 26, yPercent: 70, rotation: 16, opacity: 0, duration: 0.5 * slow, ease: 'power2.in' }, 0.12)
      .to(fades, { opacity: 0, duration: 0.5 }, 0)
    // b) the flap lifts from the seal, hinged at the top, and folds back upwards
      .set(card, { visibility: 'visible' }, 0.6)
      .fromTo(flap, { rotationX: 0, transformPerspective: 1600 }, {
        rotationX: 180, duration: 0.8 * slow * 1.2, ease: 'power1.inOut',
        onUpdate() { flap.classList.toggle('is-up', gsap.getProperty(flap, 'rotationX') > 90) },
      }, 0.6)
    // c) the card slides up out of the envelope
      .to(st, { y: envTop - cardW * s0 * 0.42 - cardTop, duration: 1.1 * slow, ease: 'power2.inOut', onUpdate: draw }, 1.6)
    // d) the envelope fades away below the card; the rest of the card is revealed
      .add(() => { root.classList.add('is-done-soon') }, 2.75)
      .to(layers, { opacity: 0, y: 26, duration: 0.9 * slow, ease: 'power1.inOut' }, 2.75)
      .to(st, { clip: () => cardTop + st.y + cardH * st.s + 40, duration: 1 * slow, ease: 'power1.in', onUpdate: draw }, 2.85)
      .add(() => settle(), 3.95)

    // The envelope is gone: take it out of the page, keep the card exactly where it is,
    // then let it ease into place while the page brings its top into view.
    const settle = () => {
      const before = card.getBoundingClientRect().top
      root.classList.add('is-done')
      card.style.clipPath = ''
      card.style.transform = `scale(${st.s})`
      st.y = before - card.getBoundingClientRect().top
      const place = () => { card.style.transform = `translateY(${st.y}px) scale(${st.s})` }
      place()
      ScrollTrigger.refresh()
      const target = slot.getBoundingClientRect().top + window.scrollY - headerH()
      gsap.to(st, { y: 0, s: 1, duration: 1.2 * slow, ease: 'power2.inOut', onUpdate: place, onComplete: () => { card.style.transform = '' } })
      scrollTo(Math.max(0, target), 1.4 * slow)
      gsap.fromTo(after, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 1, delay: 0.5, ease: 'power2.out', clearProps: 'transform' })
    }
  }
  seal.addEventListener('click', open)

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

  // The RSVP card opens WhatsApp with the message written out.
  const form = root.querySelector('[data-rsvp]')
  const note = root.querySelector('[data-rsvp-note]'), fallback = root.querySelector('[data-rsvp-fallback]'), link = root.querySelector('[data-rsvp-link]')
  const send = (e) => {
    e.preventDefault()
    const d = new FormData(form)
    const name = String(d.get('name') || '').trim(), what = String(d.get('occasion') || '').trim(), when = String(d.get('date') || '').trim()
    form.querySelectorAll('.si-line').forEach((i) => i.classList.toggle('is-missing', i.required && !i.value.trim()))
    if (!name || !what) {
      note.textContent = !name ? 'Please write your name first.' : 'Please tell me what we’re celebrating.'
      note.classList.add('is-alert')
      form.querySelector('.is-missing')?.focus()
      return
    }
    note.textContent = 'Opening WhatsApp…'
    note.classList.remove('is-alert')
    const text = `Hello Yuri, I’m ${name}. I’m celebrating ${what}${when ? ` on ${when}` : ''} and I’d love you to design my invitation.`
    const url = `${root.dataset.whatsapp}?text=${encodeURIComponent(text)}`
    link.href = url
    openOutside(url, () => { fallback.hidden = false; note.textContent = 'Your RSVP opens a WhatsApp chat with me.' })
  }
  form?.addEventListener('submit', send)
  extras.push({ destroy: () => { clearInterval(timer); tl?.kill(); seal.removeEventListener('click', open); form?.removeEventListener('submit', send) } })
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

// ---------- Shop: the girl at the wall of doors ----------
// When the scene comes into view she walks up to the wall, then waits, swaying,
// with the key glinting. Tapping a door sends her walking to it; she steps
// through and that door's page fades in.
function doorsWall() {
  const scene = document.querySelector('.shop-doors.scene')
  if (!scene) return
  const girl = scene.querySelector('.doors-girl'), body = girl.querySelector('img'), glint = scene.querySelector('.key-glint')
  const flash = document.querySelector('.door-flash')
  let gait = null, idle = null, going = false
  const stopWalking = () => { gait?.kill(); gait = null; gsap.to(body, { yPercent: 0, rotation: 0, skewX: 0, duration: 0.4 }) }
  const sway = () => {
    idle = gsap.to(body, { rotation: 0.8, duration: 2.6, ease: 'sine.inOut', yoyo: true, repeat: -1 })
  }
  if (glint) gsap.to(glint, { opacity: 1, scale: 1.25, duration: 1.1, ease: 'sine.inOut', yoyo: true, repeat: -1 })

  // Walk in from the front of the picture.
  gsap.set(girl, { scale: 1.45, yPercent: 16, xPercent: -8, transformOrigin: '50% 96%' })
  const walkIn = () => {
    gait = walk(body)
    gsap.to(girl, { scale: 1, yPercent: 0, xPercent: 0, duration: 3, ease: 'power1.out', onComplete: () => { stopWalking(); sway() } })
  }
  ScrollTrigger.create({ trigger: girl, start: 'top 95%', once: true, onEnter: walkIn })

  // Tap a door: she walks to it and goes through.
  const choose = (e) => {
    const door = e.target.closest('.door')
    if (!door || going || e.metaKey || e.ctrlKey || e.shiftKey) return
    e.preventDefault()
    going = true
    idle?.kill()
    lenis?.stop()
    const d = door.getBoundingClientRect(), g = girl.getBoundingClientRect()
    const feetX = g.left + g.width / 2, feetY = g.top + g.height * 0.96
    const scale = gsap.utils.clamp(0.35, 0.9, (d.height * 1.15) / g.height)
    const x = d.left + d.width / 2 - feetX + (gsap.getProperty(girl, 'x') || 0)
    const y = d.bottom - feetY + (gsap.getProperty(girl, 'y') || 0)
    door.classList.add('is-chosen')
    gsap.killTweensOf(girl)
    gait?.kill(); gait = walk(body, 0.36)
    gsap.timeline({ onComplete: () => { gait?.kill(); lenis?.start(); navigate(door.getAttribute('href')) } })
      .to(girl, { x, y, scale, xPercent: 0, yPercent: 0, duration: 1.9, ease: 'power1.inOut' }, 0)
      .to(girl, { opacity: 0, duration: 0.5, ease: 'power1.in' }, 1.6)
      .to(flash, { autoAlpha: 1, duration: 0.6, ease: 'power1.in' }, 1.7)
  }
  scene.addEventListener('click', choose)
  extras.push({ destroy: () => { gait?.kill(); idle?.kill(); scene.removeEventListener('click', choose); gsap.set(flash, { autoAlpha: 0 }) } })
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
      storyInvite()
      doorway(true)
      doorsWall()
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
    storyInvite()
    doorway()
    doorsWall()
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
function gift() {
  const dlg = document.getElementById('gift-popup')
  if (!dlg || dlg.dataset.bound) return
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
  if (seen()) return
  setTimeout(() => {
    if (seen() || dlg.open) return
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
