// What a product's gold tablet shows, in order: its video (if any), then its pictures.
//   Video:    the one added on the admin page, else public/assets/products/<slug>.mp4
//             (a video removed on the admin page is null and stays removed).
//   Pictures: the main picture (admin page, else public/assets/products/<slug>.webp),
//             then the extra pictures (admin page, else <slug>-2.webp, <slug>-3.webp … -9).
//   End video: public/assets/products/<slug>-end.mp4 is the last slide (its first frame
//             in <slug>-end-poster.webp shows until it plays).
import { asset, video as codeVideo } from './assets.js'

export function gallery(p) {
  const video = p.video ? `/media/${p.video}` : p.video === undefined ? codeVideo(`products/${p.slug}`) : null
  const main = p.image ? `/media/${p.image}` : asset(`products/${p.slug}`)
  const extras = Array.isArray(p.images)
    ? p.images.map((x) => (x.startsWith('/') ? x : `/media/${x}`))
    : [2, 3, 4, 5, 6, 7, 8, 9].map((n) => asset(`products/${p.slug}-${n}`)).filter(Boolean)
  const pictures = [main, ...extras].filter(Boolean)
  const end = codeVideo(`products/${p.slug}-end`)
  const slides = [
    ...(video ? [{ video, poster: pictures[0] }] : []),
    ...pictures.map((src) => ({ src })),
    ...(end ? [{ video: end, poster: asset(`products/${p.slug}-end-poster`) || pictures[0] }] : []),
  ]
  return { video, pictures, slides }
}
