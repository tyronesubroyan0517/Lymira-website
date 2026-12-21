// Product galleries in the gold tablets: swipe (native scroll-snap), arrows, dots, and a
// video that loads only when near the screen, plays while it is in view and on its slide,
// and pauses otherwise. Runs after every page change (Astro view transitions).
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
let near, seen

export function galleries() {
  near?.disconnect(); seen?.disconnect()
  const boxes = [...document.querySelectorAll('.pg')]
  if (!boxes.length) return

  // Load a video's file only when its tablet is close to the screen.
  near = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return
    const v = e.target.querySelector('video[data-src]')
    if (v) { v.src = v.dataset.src; v.removeAttribute('data-src'); v.preload = 'auto' }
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
    const video = box.querySelector('video')
    const play = box.querySelector('[data-play]')
    const dots = [...box.querySelectorAll('.pg-dot')]
    let current = 0, userPaused = calm()

    const sync = () => {
      if (!video) return
      const want = box._inView && current === 0 && !userPaused
      if (want && video.paused) video.play().catch(() => { userPaused = true; label() })
      if (!want && !video.paused) video.pause()
      label()
    }
    const label = () => {
      if (!play) return
      const playing = !video.paused || (box._inView && current === 0 && !userPaused)
      play.classList.toggle('is-paused', !playing)
      play.setAttribute('aria-label', playing ? 'Pause the video' : 'Play the video')
    }
    box._sync = sync
    if (video) { video.addEventListener('play', label); video.addEventListener('pause', label) }
    play?.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); userPaused = !video.paused; if (userPaused) video.pause(); else video.play().catch(() => {}); label() })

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
