// Product galleries in the gold tablets: swipe (native scroll-snap), arrows, dots, and a
// video that loads only when near the screen, plays while it is in view and on its slide,
// and pauses otherwise. Runs after every page change (Astro view transitions).
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
let near, seen

export function galleries() {
  near?.disconnect(); seen?.disconnect()
  const boxes = [...document.querySelectorAll('.pg')]
  if (!boxes.length) return

  // Note when a tablet comes close to the screen (its video may then load).
  near = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return
    e.target._near = true
    e.target._sync?.()
    near.unobserve(e.target)
  }), { rootMargin: '400px 0px' })
  // Play while at least half of the tablet is in view.
  seen = new IntersectionObserver((entries) => entries.forEach((e) => {
    e.target._inView = e.isIntersecting
    e.target._sync?.()
  }), { threshold: 0.5 })

  boxes.forEach((box) => {
    if (box._ready) { near.observe(box); seen.observe(box); return }
    box._ready = true
    const track = box.querySelector('[data-track]')
    const slides = track ? [...track.children] : []
    // Each video knows its slide; only the one on the current slide plays.
    const vids = slides.map((el, i) => ({ i, v: el.querySelector('video'), btn: el.querySelector('[data-play]'), paused: calm() })).filter((x) => x.v)
    const dots = [...box.querySelectorAll('.pg-dot')]
    let current = 0

    const label = (x) => {
      const playing = !x.v.paused
      x.btn?.classList.toggle('is-paused', !playing)
      x.btn?.setAttribute('aria-label', playing ? 'Pause the video' : 'Play the video')
    }
    const load = (v) => { if (v.dataset.src) { v.src = v.dataset.src; v.removeAttribute('data-src'); v.preload = 'auto' } }
    const sync = () => vids.forEach((x) => {
      // A video's file loads once its tablet is near the screen and its slide is current or next to it.
      if (box._near && Math.abs(current - x.i) <= 1) load(x.v)
      const want = box._inView && current === x.i && !x.paused
      if (want && x.v.paused) x.v.play().catch(() => { x.paused = true; label(x) })
      if (!want && !x.v.paused) x.v.pause()
      label(x)
    })
    box._sync = sync
    vids.forEach((x) => {
      x.v.addEventListener('play', () => label(x)); x.v.addEventListener('pause', () => label(x))
      x.btn?.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); x.paused = !x.v.paused; sync() })
    })

    if (track && dots.length) {
      const go = (i) => {
        const n = dots.length
        const to = (i + n) % n
        track.scrollTo({ left: to * track.clientWidth, behavior: calm() ? 'auto' : 'smooth' })
      }
      box.querySelector('[data-prev]')?.addEventListener('click', (e) => { e.preventDefault(); go(current - 1) })
      box.querySelector('[data-next]')?.addEventListener('click', (e) => { e.preventDefault(); go(current + 1) })
      track.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight') { e.preventDefault(); go(current + 1) }
        if (e.key === 'ArrowLeft') { e.preventDefault(); go(current - 1) }
      })
      track.addEventListener('scroll', () => {
        const i = Math.round(track.scrollLeft / Math.max(1, track.clientWidth))
        if (i === current) return
        current = i
        dots.forEach((d, k) => d.classList.toggle('on', k === i))
        sync()
      }, { passive: true })
    }
    near.observe(box); seen.observe(box)
  })
}
